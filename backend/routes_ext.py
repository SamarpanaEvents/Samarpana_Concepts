import os
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Literal, Optional

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from db import db
from notifications import notify_new_enquiry
from security import get_current_user, hash_password, public_user, set_auth_cookies, verify_password

router = APIRouter(prefix="/api")
APP_URL = os.environ.get("APP_URL", "").rstrip("/")


def _now():
    return datetime.now(timezone.utc)


class EnquiryItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    vendor_id: str
    vendor_name: str = ""
    title: str
    price: Optional[float] = None


class EnquiryCreate(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    event_date: Optional[str] = None
    district: Optional[str] = None
    notes: Optional[str] = None
    items: List[EnquiryItem] = []

    @field_validator("name", "phone")
    @classmethod
    def required(cls, v):
        if not v or not v.strip():
            raise ValueError("required")
        return v.strip()


class VendorLeadCreate(BaseModel):
    business_name: str
    owner_name: str
    phone: str
    email: Optional[str] = None
    categories: List[str] = []
    district: Optional[str] = None
    message: Optional[str] = None

    @field_validator("business_name", "owner_name", "phone")
    @classmethod
    def required(cls, v):
        if not v or not v.strip():
            raise ValueError("required")
        return v.strip()


class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=8)

    @field_validator("name")
    @classmethod
    def name_required(cls, v):
        if not v or not v.strip():
            raise ValueError("required")
        return v.strip()


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class GoogleIn(BaseModel):
    session_id: str = Field(min_length=5)


class ToggleFavIn(BaseModel):
    vendor_id: str


class BasketIn(BaseModel):
    items: List[dict] = Field(max_length=50)


class StatusIn(BaseModel):
    enquiry_id: str
    item_id: str
    status: Literal["accepted", "declined"]


async def _check_lock(identifier: str):
    doc = await db.login_attempts.find_one({"identifier": identifier}, {"_id": 0})
    if doc and doc.get("locked_until"):
        lu = doc["locked_until"]
        if isinstance(lu, str):
            lu = datetime.fromisoformat(lu)
        if lu.tzinfo is None:
            lu = lu.replace(tzinfo=timezone.utc)
        if lu > _now():
            raise HTTPException(status_code=429, detail="Too many attempts. Try again in 15 minutes.")


async def _register_fail(identifier: str):
    await db.login_attempts.update_one(
        {"identifier": identifier},
        {"$inc": {"count": 1}, "$set": {"updated_at": _now().isoformat()}},
        upsert=True,
    )
    doc = await db.login_attempts.find_one({"identifier": identifier}, {"_id": 0})
    if doc and doc.get("count", 0) >= 5:
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$set": {"locked_until": (_now() + timedelta(minutes=15)).isoformat(), "count": 0}},
        )


# ---------------- auth ----------------

@router.post("/auth/register")
async def auth_register(input: RegisterIn, response: Response):
    email = input.email.lower()
    if await db.users.find_one({"email": email}, {"_id": 0}):
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please sign in.")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user = {
        "user_id": user_id, "email": email, "name": input.name, "role": "family",
        "password_hash": hash_password(input.password), "created_at": _now().isoformat(),
    }
    await db.users.insert_one(user)
    set_auth_cookies(response, user_id, email)
    return {"user": public_user(user)}


@router.post("/auth/login")
async def auth_login(input: LoginIn, request: Request, response: Response):
    email = input.email.lower()
    identifier = f"{request.client.host if request.client else 'unknown'}:{email}"
    await _check_lock(identifier)
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not user.get("password_hash") or not verify_password(input.password, user["password_hash"]):
        await _register_fail(identifier)
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    await db.login_attempts.delete_one({"identifier": identifier})
    set_auth_cookies(response, user["user_id"], email)
    return {"user": public_user(user)}


@router.post("/auth/logout")
async def auth_logout(request: Request, response: Response, user=Depends(get_current_user)):
    st = request.cookies.get("session_token")
    if st:
        await db.user_sessions.delete_one({"session_token": st})
    for name in ("access_token", "refresh_token", "session_token"):
        response.delete_cookie(name, path="/")
    return {"ok": True}


@router.get("/auth/me")
async def auth_me(user=Depends(get_current_user)):
    return user


@router.post("/auth/refresh")
async def auth_refresh(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    import jwt as pyjwt

    try:
        payload = pyjwt.decode(token, os.environ["JWT_SECRET"], algorithms=["HS256"])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    set_auth_cookies(response, user["user_id"], user["email"])
    return {"ok": True}


@router.post("/auth/google")
async def auth_google(input: GoogleIn, response: Response):
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            r = await client.get(
                "https://api.emergent.sh/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": input.session_id},
            )
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Could not verify Google session")
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid Google session")
    data = r.json()
    email = data["email"].lower()

    user = await db.users.find_one({"email": email}, {"_id": 0})
    if user:
        updates = {"picture": data.get("picture")}
        if data.get("name"):
            updates["name"] = data["name"]
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": updates})
        user.update(updates)
    else:
        user = {
            "user_id": f"user_{uuid.uuid4().hex[:12]}", "email": email,
            "name": data.get("name") or email.split("@")[0], "role": "family",
            "picture": data.get("picture"), "created_at": _now().isoformat(),
        }
        await db.users.insert_one(user)

    await db.user_sessions.insert_one({
        "user_id": user["user_id"], "session_token": data["session_token"],
        "expires_at": _now() + timedelta(days=7), "created_at": _now().isoformat(),
    })
    response.set_cookie(key="session_token", value=data["session_token"], httponly=True, secure=True, samesite="none", max_age=604800, path="/")
    return {"user": public_user(user)}


# ---------------- favorites & basket ----------------

@router.get("/favorites")
async def get_favorites(user=Depends(get_current_user)):
    doc = await db.favorites.find_one({"user_id": user["user_id"]}, {"_id": 0})
    ids = (doc or {}).get("vendor_ids", [])
    vendors = await db.vendors.find({"id": {"$in": ids}}, {"_id": 0}).to_list(100)
    return {"vendors": vendors}


@router.post("/favorites/toggle")
async def toggle_favorite(input: ToggleFavIn, user=Depends(get_current_user)):
    if not await db.vendors.find_one({"id": input.vendor_id}, {"_id": 0}):
        raise HTTPException(status_code=404, detail="Vendor not found")
    doc = await db.favorites.find_one({"user_id": user["user_id"]}, {"_id": 0})
    ids = (doc or {}).get("vendor_ids", [])
    favorited = input.vendor_id not in ids
    new_ids = ([input.vendor_id] + ids) if favorited else [i for i in ids if i != input.vendor_id]
    await db.favorites.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"vendor_ids": new_ids, "updated_at": _now().isoformat()}},
        upsert=True,
    )
    return {"favorited": favorited}


@router.get("/basket")
async def get_basket(user=Depends(get_current_user)):
    doc = await db.baskets.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return {"items": (doc or {}).get("items", [])}


@router.put("/basket")
async def put_basket(input: BasketIn, user=Depends(get_current_user)):
    await db.baskets.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"items": input.items, "updated_at": _now().isoformat()}},
        upsert=True,
    )
    return {"ok": True, "items_count": len(input.items)}


# ---------------- enquiries & vendor leads ----------------

@router.post("/enquiries")
async def create_enquiry(input: EnquiryCreate, background: BackgroundTasks):
    doc = input.model_dump()
    doc["id"] = f"ENQ-{int(_now().timestamp())}"
    doc["status"] = "received"
    doc["created_at"] = _now().isoformat()
    for it in doc["items"]:
        it["id"] = f"it-{uuid.uuid4().hex[:8]}"
        it["status"] = "pending"
    await db.enquiries.insert_one(doc)
    background.add_task(notify_new_enquiry, doc)
    if doc.get("event_date"):
        for it in doc["items"]:
            await db.availability.update_one(
                {"vendor_id": it["vendor_id"]},
                {"$addToSet": {"blocked_dates": doc["event_date"]}, "$set": {"vendor_id": it["vendor_id"], "updated_at": _now().isoformat()}},
                upsert=True,
            )
    return {"id": doc["id"], "status": "received", "items_count": len(doc["items"])}


@router.post("/vendor-leads")
async def create_vendor_lead(input: VendorLeadCreate):
    doc = input.model_dump()
    doc["id"] = f"LEAD-{int(_now().timestamp())}"
    doc["status"] = "new"
    doc["created_at"] = _now().isoformat()
    await db.vendor_leads.insert_one(doc)
    doc.pop("_id", None)
    return {"id": doc["id"], "status": "received"}


# ---------------- vendor portal ----------------

@router.get("/vendor/dashboard")
async def vendor_dashboard(user=Depends(get_current_user)):
    if user.get("role") != "vendor" or not user.get("vendor_id"):
        raise HTTPException(status_code=403, detail="Vendor access only")
    vid = user["vendor_id"]
    vendor = await db.vendors.find_one({"id": vid}, {"_id": 0})
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor profile not found")
    enq = await db.enquiries.find({"items.vendor_id": vid}, {"_id": 0}).sort("created_at", -1).limit(100).to_list(100)
    rows = []
    for e in enq:
        changed = False
        for i in e.get("items", []):
            if not i.get("id"):
                i["id"] = f"it-{uuid.uuid4().hex[:8]}"
                i.setdefault("status", "pending")
                changed = True
        if changed:
            await db.enquiries.update_one({"id": e["id"]}, {"$set": {"items": e["items"]}})
        rows.append({
            "id": e.get("id"), "name": e.get("name"), "phone": e.get("phone"), "email": e.get("email"),
            "event_date": e.get("event_date"), "district": e.get("district"), "notes": e.get("notes"),
            "created_at": e.get("created_at"),
            "items": [i for i in e.get("items", []) if i.get("vendor_id") == vid],
        })
    return {"vendor": vendor, "enquiries": rows}


class PackageIn(BaseModel):
    id: str
    title: str = Field(min_length=1)
    price: float = 0
    features: List[str] = []


class VendorProfileIn(BaseModel):
    name: Optional[str] = None
    tagline: Optional[str] = None
    about: Optional[str] = None
    categories: Optional[List[str]] = None
    district: Optional[str] = None
    pincode: Optional[str] = None
    response_time: Optional[str] = None
    years: Optional[int] = None
    starting_price: Optional[float] = None
    image: Optional[str] = None
    gallery: Optional[List[str]] = None
    packages: Optional[List[PackageIn]] = None


@router.get("/vendor/profile")
async def get_vendor_profile(user=Depends(get_current_user)):
    if user.get("role") != "vendor" or not user.get("vendor_id"):
        raise HTTPException(status_code=403, detail="Vendor access only")
    vendor = await db.vendors.find_one({"id": user["vendor_id"]}, {"_id": 0})
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor profile not found")
    return vendor


@router.patch("/vendor/profile")
async def update_vendor_profile(input: VendorProfileIn, user=Depends(get_current_user)):
    if user.get("role") != "vendor" or not user.get("vendor_id"):
        raise HTTPException(status_code=403, detail="Vendor access only")
    updates = {k: v for k, v in input.model_dump().items() if v is not None}
    if not updates:
        return {"ok": True}
    await db.vendors.update_one({"id": user["vendor_id"]}, {"$set": updates})
    vendor = await db.vendors.find_one({"id": user["vendor_id"]}, {"_id": 0})
    return {"ok": True, "vendor": vendor}


class AvailabilityIn(BaseModel):
    blocked_dates: List[str] = []


@router.get("/vendor/availability")
async def get_own_availability(user=Depends(get_current_user)):
    if user.get("role") != "vendor" or not user.get("vendor_id"):
        raise HTTPException(status_code=403, detail="Vendor access only")
    doc = await db.availability.find_one({"vendor_id": user["vendor_id"]}, {"_id": 0})
    return {"vendor_id": user["vendor_id"], "blocked_dates": (doc or {}).get("blocked_dates", [])}


@router.put("/vendor/availability")
async def put_availability(input: AvailabilityIn, user=Depends(get_current_user)):
    if user.get("role") != "vendor" or not user.get("vendor_id"):
        raise HTTPException(status_code=403, detail="Vendor access only")
    dates = sorted({d.strip() for d in input.blocked_dates if d and d.strip()})
    await db.availability.update_one(
        {"vendor_id": user["vendor_id"]},
        {"$set": {"vendor_id": user["vendor_id"], "blocked_dates": dates, "updated_at": _now().isoformat()}},
        upsert=True,
    )
    return {"ok": True, "blocked_dates": dates}


@router.get("/vendors/{vendor_id}/availability")
async def get_vendor_availability_public(vendor_id: str):
    doc = await db.availability.find_one({"vendor_id": vendor_id}, {"_id": 0})
    return {"vendor_id": vendor_id, "blocked_dates": (doc or {}).get("blocked_dates", [])}


@router.patch("/vendor/enquiries/status")
async def update_enquiry_item_status(input: StatusIn, user=Depends(get_current_user)):
    if user.get("role") != "vendor" or not user.get("vendor_id"):
        raise HTTPException(status_code=403, detail="Vendor access only")
    res = await db.enquiries.update_one(
        {"id": input.enquiry_id, "items.id": input.item_id, "items.vendor_id": user["vendor_id"]},
        {"$set": {"items.$.status": input.status, "items.$.status_updated_at": _now().isoformat()}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Enquiry item not found")
    return {"ok": True, "status": input.status}


# ---------------- concierge (admin) ----------------

async def require_admin(user=Depends(get_current_user)):
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access only")
    return user


@router.get("/concierge/leads")
async def concierge_leads(admin=Depends(require_admin)):
    docs = await db.vendor_leads.find({}, {"_id": 0}).sort("created_at", -1).limit(100).to_list(100)
    return {"leads": docs}


@router.get("/concierge/enquiries")
async def concierge_enquiries(admin=Depends(require_admin)):
    docs = await db.enquiries.find({}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return {"enquiries": docs}


@router.post("/concierge/leads/{lead_id}/approve")
async def approve_lead(lead_id: str, admin=Depends(require_admin)):
    lead = await db.vendor_leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if lead.get("status") == "approved":
        raise HTTPException(status_code=400, detail="This lead is already approved")

    slug = re.sub(r"[^a-z0-9]+", "-", lead["business_name"].lower()).strip("-")
    vid = f"{slug}-{uuid.uuid4().hex[:4]}"
    first_cat = (lead.get("categories") or ["venue"])[0]
    cat = await db.categories.find_one({"id": first_cat}, {"_id": 0})
    vendor = {
        "id": vid, "name": lead["business_name"],
        "tagline": lead.get("message") or "New on Samarpana - full profile coming soon",
        "categories": lead.get("categories") or [], "district": lead.get("district") or "Kochi",
        "pincode": "682001", "rating": 0, "reviews_count": 0, "years": 0, "response_time": "-",
        "featured": False, "verified": False,
        "image": (cat or {}).get("image") or "https://images.unsplash.com/photo-1587271407850-8d438ca9fdf2?w=1200&q=80&auto=format&fit=crop",
        "gallery": [], "about": lead.get("message") or f"{lead['business_name']} joined Samarpana through concierge approval.",
        "starting_price": 0, "packages": [], "reviews": [],
    }
    temp_password = "Sam-" + secrets.token_urlsafe(6)
    email = (lead.get("email") or f"{vid}@samarpana.in").lower()
    user = {
        "user_id": f"user_{uuid.uuid4().hex[:12]}", "email": email, "name": lead["owner_name"],
        "role": "vendor", "vendor_id": vid, "password_hash": hash_password(temp_password),
        "created_at": _now().isoformat(),
    }
    try:
        await db.vendors.insert_one(vendor)
        await db.users.insert_one(user)
    except Exception:
        raise HTTPException(status_code=400, detail="Could not create the vendor account (email may already be registered)")
    await db.vendor_leads.update_one(
        {"id": lead_id},
        {"$set": {"status": "approved", "vendor_id": vid, "approved_at": _now().isoformat()}},
    )
    return {"vendor_id": vid, "email": email, "temp_password": temp_password, "login_url": f"{os.environ.get('FRONTEND_URL', APP_URL)}/login"}
