import hashlib
import os
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from html import escape
from typing import List, Literal, Optional
from urllib.parse import urlparse

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from psycopg.errors import UniqueViolation
from psycopg.types.json import Jsonb
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from starlette.concurrency import run_in_threadpool

from db import connection, insert, one, query, update
from locations import CITY_PINCODES
from notifications import notify_new_enquiry, password_reset_email_configured, send_password_reset_email
from seed_data import SAMPLE_VENDOR_IDS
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
    offered_price: Optional[int] = Field(default=None, strict=True, gt=0, le=1_000_000_000)
    mode: Optional[Literal["celebration", "condolence"]] = None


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


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str = Field(pattern=r"^[A-Za-z0-9_-]{43}$")
    password: str = Field(min_length=8, max_length=72)

    @field_validator("password")
    @classmethod
    def password_fits_bcrypt(cls, password):
        if len(password.encode("utf-8")) > 72:
            raise ValueError("Use a password of at most 72 UTF-8 bytes")
        return password


class ToggleFavIn(BaseModel):
    vendor_id: str


class BasketIn(BaseModel):
    items: List[dict] = Field(max_length=50)


class StatusIn(BaseModel):
    enquiry_id: str
    item_id: str
    status: Literal["accepted", "declined", "quoted", "countered"]
    revision: int = Field(default=0, ge=0)
    amount: Optional[int] = Field(default=None, strict=True, gt=0, le=1_000_000_000)
    details: str = Field(default="", max_length=2000)


async def _check_lock(identifier: str):
    doc = await one("select * from samarpana.login_attempts where identifier = %s", (identifier,))
    if doc and doc.get("locked_until"):
        lu = doc["locked_until"]
        if isinstance(lu, str):
            lu = datetime.fromisoformat(lu)
        if lu.tzinfo is None:
            lu = lu.replace(tzinfo=timezone.utc)
        if lu > _now():
            raise HTTPException(status_code=429, detail="Too many attempts. Try again in 15 minutes.")


async def _register_fail(identifier: str):
    await query("""
        insert into samarpana.login_attempts as attempts (identifier, count)
        values (%s, 1)
        on conflict (identifier) do update set
            count = case when attempts.count >= 4 then 0 else attempts.count + 1 end,
            locked_until = case when attempts.count >= 4 then now() + interval '15 minutes'
                                else attempts.locked_until end,
            updated_at = now()
        where attempts.locked_until is null or attempts.locked_until <= now()
    """, (identifier,))


# ---------------- auth ----------------

@router.post("/auth/register")
async def auth_register(input: RegisterIn, response: Response):
    email = input.email.lower()
    if await one("select * from samarpana.users where email = %s", (email,)):
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please sign in.")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user = {
        "user_id": user_id, "email": email, "name": input.name, "role": "family",
        "password_hash": hash_password(input.password), "created_at": _now().isoformat(),
    }
    try:
        await insert("users", user)
    except UniqueViolation as exc:
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please sign in.") from exc
    set_auth_cookies(response, user_id, email)
    return {"user": public_user(user)}


@router.post("/auth/login")
async def auth_login(input: LoginIn, request: Request, response: Response):
    email = input.email.lower()
    identifier = f"{request.client.host if request.client else 'unknown'}:{email}"
    await _check_lock(identifier)
    user = await one("select * from samarpana.users where email = %s", (email,))
    if not user or not user.get("password_hash") or not verify_password(input.password, user["password_hash"]):
        await _register_fail(identifier)
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    await query("delete from samarpana.login_attempts where identifier = %s", (identifier,))
    set_auth_cookies(response, user["user_id"], email, user.get("session_version", 0))
    return {"user": public_user(user)}


async def _send_password_reset(email: str, frontend_url: str):
    token = secrets.token_urlsafe(32)
    digest = hashlib.sha256(token.encode("ascii")).hexdigest()
    reset = await one("""
        insert into samarpana.password_resets as reset
            (user_id, token_digest, requested_at, expires_at)
        select user_id, %s, now(), now() + interval '30 minutes'
        from samarpana.users
        where email = %s and password_hash is not null
        on conflict (user_id) do update
        set token_digest = excluded.token_digest,
            requested_at = excluded.requested_at,
            expires_at = excluded.expires_at
        where reset.requested_at <= now() - interval '2 minutes'
        returning user_id
    """, (digest, email))
    if reset:
        link = f"{frontend_url}/login#reset={token}"
        sent = await send_password_reset_email(
            to=email,
            subject="Reset your Samarpana Concepts password",
            html=(
                '<p>Use the link below to choose a new password for Samarpana Concepts.</p>'
                f'<p><a href="{escape(link, quote=True)}">Reset password</a></p>'
                '<p>This link expires in 30 minutes. If you did not request it, you can ignore this email.</p>'
            ),
        )
        if not sent:
            await query("delete from samarpana.password_resets where token_digest = %s", (digest,))


@router.post("/auth/forgot-password", status_code=202)
async def forgot_password(input: ForgotPasswordIn, request: Request, background: BackgroundTasks):
    frontend_url = os.environ.get("FRONTEND_URL", "").rstrip("/")
    origin = urlparse(frontend_url)
    if (origin.scheme != "https" or not origin.hostname or origin.username is not None
            or origin.path or origin.query or origin.fragment
            or not password_reset_email_configured()):
        raise HTTPException(status_code=503, detail="Password reset email is currently unavailable.")
    identifier = f"password-reset:{request.client.host if request.client else 'unknown'}"
    await _check_lock(identifier)
    await _register_fail(identifier)
    background.add_task(_send_password_reset, input.email.lower(), frontend_url)
    return {"message": "If an account with a password matches this email, we'll send a reset link."}


@router.post("/auth/reset-password")
async def reset_password(input: ResetPasswordIn, response: Response):
    digest = hashlib.sha256(input.token.encode("ascii")).hexdigest()
    async with connection() as conn:
        reset = await one("""
            delete from samarpana.password_resets
            where token_digest = %s and expires_at > now()
            returning user_id
        """, (digest,), conn=conn)
        if not reset:
            raise HTTPException(status_code=400, detail="This reset link is invalid or expired. Request a new link.")
        user_id = reset["user_id"]
        password_hash = await run_in_threadpool(hash_password, input.password)
        await query("""
            update samarpana.users
            set password_hash = %s, session_version = session_version + 1
            where user_id = %s
        """, (password_hash, user_id), conn=conn)
        await query("delete from samarpana.user_sessions where user_id = %s", (user_id,), conn=conn)
    for name in ("access_token", "refresh_token", "session_token"):
        response.delete_cookie(name, path="/", secure=True, httponly=True, samesite="none")
    return {"ok": True}


@router.post("/auth/logout")
async def auth_logout(request: Request, response: Response, user=Depends(get_current_user)):
    st = request.cookies.get("session_token")
    if st:
        await query("delete from samarpana.user_sessions where session_token = %s", (st,))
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
    user = await one("select * from samarpana.users where user_id = %s", (payload["sub"],))
    if not user or payload.get("ver", 0) != user.get("session_version", 0):
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    set_auth_cookies(response, user["user_id"], user["email"], user.get("session_version", 0))
    return {"ok": True}


# ---------------- favorites & basket ----------------

@router.get("/favorites")
async def get_favorites(user=Depends(get_current_user)):
    doc = await one("select * from samarpana.favorites where user_id = %s", (user["user_id"],))
    ids = (doc or {}).get("vendor_ids", [])
    vendors = await query("select * from samarpana.vendors where id = any(%s) limit 100", (ids,))
    return {"vendors": vendors}


@router.post("/favorites/toggle")
async def toggle_favorite(input: ToggleFavIn, user=Depends(get_current_user)):
    if not await one("select * from samarpana.vendors where id = %s", (input.vendor_id,)):
        raise HTTPException(status_code=404, detail="Vendor not found")
    async with connection() as conn:
        await query(
            "insert into samarpana.favorites (user_id) values (%s) on conflict do nothing",
            (user["user_id"],), conn=conn,
        )
        doc = await one(
            "select vendor_ids from samarpana.favorites where user_id = %s for update",
            (user["user_id"],), conn=conn,
        )
        ids = doc["vendor_ids"]
        favorited = input.vendor_id not in ids
        new_ids = [input.vendor_id, *ids] if favorited else [i for i in ids if i != input.vendor_id]
        await query(
            "update samarpana.favorites set vendor_ids = %s, updated_at = now() where user_id = %s",
            (new_ids, user["user_id"]), conn=conn,
        )
    return {"favorited": favorited}


@router.get("/basket")
async def get_basket(user=Depends(get_current_user)):
    doc = await one("select * from samarpana.baskets where user_id = %s", (user["user_id"],))
    return {"items": (doc or {}).get("items", [])}


@router.put("/basket")
async def put_basket(input: BasketIn, user=Depends(get_current_user)):
    await query("""
        insert into samarpana.baskets (user_id, items) values (%s, %s)
        on conflict (user_id) do update set items = excluded.items, updated_at = now()
    """, (user["user_id"], Jsonb(input.items)))
    return {"ok": True, "items_count": len(input.items)}


# ---------------- enquiries & vendor leads ----------------

@router.get("/marketplace/stats")
async def marketplace_stats(response: Response):
    response.headers["Cache-Control"] = "no-store"
    return await one("""
        select
            (select count(*) from samarpana.vendors
             where verified and id <> all(%s) and id not like 'demo-%%') as verified_vendors,
            (select count(*) from samarpana.enquiries
             where status = 'completed') as completed_celebrations
    """, (list(SAMPLE_VENDOR_IDS),))


@router.post("/enquiries")
async def create_enquiry(input: EnquiryCreate, background: BackgroundTasks, user=Depends(get_current_user)):
    if user.get("role") != "family":
        raise HTTPException(status_code=403, detail="Sign in as a customer to send an enquiry.")
    doc = input.model_dump()
    doc["customer_id"] = user["user_id"]
    if any(item["offered_price"] is not None for item in doc["items"]):
        if not (doc.get("notes") or "").strip():
            raise HTTPException(status_code=422, detail="Describe the service you are requesting.")
    doc["id"] = f"ENQ-{uuid.uuid4().hex[:12]}"
    doc["status"] = "received"
    doc["created_at"] = _now().isoformat()
    for it in doc["items"]:
        it["id"] = f"it-{uuid.uuid4().hex[:8]}"
        it["status"] = "pending"
    async with connection() as conn:
        await insert("enquiries", doc, conn=conn)
        if doc.get("event_date"):
            for vendor_id in sorted({item["vendor_id"] for item in doc["items"]}):
                await query("""
                    insert into samarpana.availability as availability (vendor_id, blocked_dates)
                    values (%s, array[%s]::text[])
                    on conflict (vendor_id) do update set
                        blocked_dates = availability.blocked_dates || excluded.blocked_dates,
                        updated_at = now()
                    where not availability.blocked_dates @> excluded.blocked_dates
                """, (vendor_id, doc["event_date"]), conn=conn)
    background.add_task(notify_new_enquiry, doc)
    return {"id": doc["id"], "status": "received", "items_count": len(doc["items"]), "tracked": bool(doc.get("customer_id"))}


@router.get("/enquiries/mine")
async def my_enquiries(user=Depends(get_current_user)):
    if user.get("role") != "family":
        raise HTTPException(status_code=403, detail="Customer access only")
    rows = await query(
        """select id, event_date, created_at, items from samarpana.enquiries
           where customer_id = %s order by created_at desc, id desc""",
        (user["user_id"],),
    )
    return {"enquiries": rows}


@router.post("/vendor-leads")
async def create_vendor_lead(input: VendorLeadCreate):
    doc = input.model_dump()
    doc["id"] = f"LEAD-{uuid.uuid4().hex[:12]}"
    doc["status"] = "new"
    doc["created_at"] = _now().isoformat()
    await insert("vendor_leads", doc)
    return {"id": doc["id"], "status": "received"}


# ---------------- vendor portal ----------------

@router.get("/vendor/dashboard")
async def vendor_dashboard(user=Depends(get_current_user)):
    if user.get("role") != "vendor" or not user.get("vendor_id"):
        raise HTTPException(status_code=403, detail="Vendor access only")
    vid = user["vendor_id"]
    vendor = await one("select * from samarpana.vendors where id = %s", (vid,))
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor profile not found")
    enq = await query(
        "select * from samarpana.enquiries where items @> %s order by created_at desc limit 100",
        (Jsonb([{"vendor_id": vid}]),),
    )
    rows = []
    for e in enq:
        if any(not item.get("id") for item in e["items"]):
            async with connection() as conn:
                current = await one(
                    "select items from samarpana.enquiries where id = %s for update",
                    (e["id"],), conn=conn,
                )
                e["items"] = current["items"]
                for item in e["items"]:
                    if not item.get("id"):
                        item["id"] = f"it-{uuid.uuid4().hex[:8]}"
                        item.setdefault("status", "pending")
                await update("enquiries", "id", e["id"], {"items": e["items"]}, conn=conn)
        rows.append({
            "id": e.get("id"), "name": e.get("name"), "phone": e.get("phone"), "email": e.get("email"),
            "event_date": e.get("event_date"), "district": e.get("district"), "notes": e.get("notes"),
            "created_at": e.get("created_at"),
            "tracked": bool(e.get("customer_id")),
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
    vendor = await one("select * from samarpana.vendors where id = %s", (user["vendor_id"],))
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
    await update("vendors", "id", user["vendor_id"], updates)
    vendor = await one("select * from samarpana.vendors where id = %s", (user["vendor_id"],))
    return {"ok": True, "vendor": vendor}


class AvailabilityIn(BaseModel):
    blocked_dates: List[str] = []


@router.get("/vendor/availability")
async def get_own_availability(user=Depends(get_current_user)):
    if user.get("role") != "vendor" or not user.get("vendor_id"):
        raise HTTPException(status_code=403, detail="Vendor access only")
    doc = await one("select * from samarpana.availability where vendor_id = %s", (user["vendor_id"],))
    return {"vendor_id": user["vendor_id"], "blocked_dates": (doc or {}).get("blocked_dates", [])}


@router.put("/vendor/availability")
async def put_availability(input: AvailabilityIn, user=Depends(get_current_user)):
    if user.get("role") != "vendor" or not user.get("vendor_id"):
        raise HTTPException(status_code=403, detail="Vendor access only")
    dates = sorted({d.strip() for d in input.blocked_dates if d and d.strip()})
    await query("""
        insert into samarpana.availability (vendor_id, blocked_dates) values (%s, %s)
        on conflict (vendor_id) do update set blocked_dates = excluded.blocked_dates, updated_at = now()
    """, (user["vendor_id"], dates))
    return {"ok": True, "blocked_dates": dates}


@router.get("/vendors/{vendor_id}/availability")
async def get_vendor_availability_public(vendor_id: str):
    doc = await one("select * from samarpana.availability where vendor_id = %s", (vendor_id,))
    return {"vendor_id": vendor_id, "blocked_dates": (doc or {}).get("blocked_dates", [])}


@router.patch("/vendor/enquiries/status")
async def update_enquiry_item_status(input: StatusIn, user=Depends(get_current_user)):
    if user.get("role") != "vendor" or not user.get("vendor_id"):
        raise HTTPException(status_code=403, detail="Vendor access only")
    return await change_enquiry_status(input, vendor_id=user["vendor_id"])


@router.patch("/enquiries/mine/status")
async def respond_to_quote(input: StatusIn, user=Depends(get_current_user)):
    if user.get("role") != "family":
        raise HTTPException(status_code=403, detail="Customer access only")
    return await change_enquiry_status(input, customer_id=user["user_id"])


async def change_enquiry_status(input: StatusIn, *, vendor_id=None, customer_id=None):
    is_vendor = vendor_id is not None
    async with connection() as conn:
        enquiry = await one(
            "select customer_id, items from samarpana.enquiries where id = %s for update",
            (input.enquiry_id,), conn=conn,
        )
        if not enquiry or (not is_vendor and enquiry["customer_id"] != customer_id):
            raise HTTPException(status_code=404, detail="Enquiry item not found")
        item = next((item for item in enquiry["items"] if item.get("id") == input.item_id
                     and (not is_vendor or item.get("vendor_id") == vendor_id)), None)
        if item is None:
            raise HTTPException(status_code=404, detail="Enquiry item not found")
        history = item.get("history", [])
        current = item.get("status", "pending")
        if input.revision != len(history):
            raise HTTPException(status_code=409, detail="This enquiry changed. Review the latest update and try again.")
        allowed = {
            "pending": {"quoted", "accepted", "declined"},
            "quoted": {"quoted", "declined"},
            "countered": {"quoted", "accepted", "declined"},
        }.get(current, set()) if is_vendor else (
            {"accepted", "declined", "countered"} if current == "quoted" else set()
        )
        if input.status not in allowed:
            raise HTTPException(status_code=409, detail="This action is unavailable for the current enquiry status.")
        details = input.details.strip()
        if input.status in {"quoted", "countered"}:
            if not enquiry["customer_id"]:
                raise HTTPException(status_code=409, detail="This enquiry has no customer account linked for negotiation.")
            if input.amount is None or not details:
                raise HTTPException(status_code=422, detail="Enter an amount and details.")
        event = {
            "status": input.status, "by": "vendor" if is_vendor else "customer",
            "at": _now().isoformat(),
        }
        if input.status in {"quoted", "countered"}:
            event.update(amount=input.amount, details=details)
        if input.status == "accepted" and current in {"quoted", "countered"}:
            event["amount"] = history[-1]["amount"]
        elif input.status == "accepted" and item.get("offered_price") is not None:
            event["amount"] = item["offered_price"]
        if input.status in {"accepted", "declined"} and details:
            event["details"] = details
        item.update(status=input.status, status_updated_at=event["at"], history=[*history, event])
        await update("enquiries", "id", input.enquiry_id, {"items": enquiry["items"]}, conn=conn)
    return {"ok": True, "status": input.status, "item": item}


# ---------------- concierge (admin) ----------------

async def require_admin(user=Depends(get_current_user)):
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access only")
    return user


@router.get("/concierge/leads")
async def concierge_leads(admin=Depends(require_admin)):
    docs = await query("""
        select l.*, v.verified
        from samarpana.vendor_leads l
        left join samarpana.vendors v on v.id = l.vendor_id
        order by l.created_at desc limit 100
    """)
    return {"leads": docs}


# Legacy items lack a mode. A celebration-only vendor makes those items unambiguous.
CELEBRATION_COMPLETION = """
    exists (
        select 1
        from jsonb_array_elements(e.items) as entry(item)
        join samarpana.vendors v on v.id = entry.item->>'vendor_id'
        where entry.item->>'status' = 'accepted'
          and v.id <> all(%s) and v.id not like 'demo-%%'
          and (
              entry.item->>'mode' = 'celebration'
              or (
                  entry.item->>'mode' is null
                  and entry.item->>'title' is distinct from 'Custom condolence request'
                  and not exists (
                      select 1 from unnest(v.categories) as c(category) where category like 'care:%%'
                  )
              )
          )
          and exists (
              select 1 from unnest(v.categories) as c(category)
              where category not like 'care:%%' and category not like 'tradition:%%'
          )
    )
"""


@router.get("/concierge/enquiries")
async def concierge_enquiries(admin=Depends(require_admin)):
    docs = await query(f"""
        select e.*, (e.status = 'received' and {CELEBRATION_COMPLETION}) as can_complete
        from samarpana.enquiries e order by e.created_at desc limit 50
    """, (list(SAMPLE_VENDOR_IDS),))
    return {"enquiries": docs}


@router.patch("/concierge/enquiries/{enquiry_id}/complete-celebration")
async def complete_celebration(enquiry_id: str, admin=Depends(require_admin)):
    completed = await one(f"""
        update samarpana.enquiries e
        set status = 'completed'
        where e.id = %s and (
            e.status = 'completed' or (e.status = 'received' and {CELEBRATION_COMPLETION})
        )
        returning status
    """, (enquiry_id, list(SAMPLE_VENDOR_IDS)))
    if not completed:
        raise HTTPException(status_code=409, detail="An accepted celebration service is required to complete this enquiry.")
    return completed


@router.patch("/concierge/leads/{lead_id}/verify")
async def verify_vendor(lead_id: str, admin=Depends(require_admin)):
    vendor = await one("""
        update samarpana.vendors v set verified = true
        from samarpana.vendor_leads l
        where l.id = %s and l.status = 'approved' and l.vendor_id = v.id
        returning v.verified
    """, (lead_id,))
    if not vendor:
        raise HTTPException(status_code=404, detail="Approved vendor not found.")
    return vendor


@router.post("/concierge/leads/{lead_id}/approve")
async def approve_lead(lead_id: str, admin=Depends(require_admin)):
    lead = await one("select * from samarpana.vendor_leads where id = %s", (lead_id,))
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if lead.get("status") == "approved":
        raise HTTPException(status_code=400, detail="This lead is already approved")

    slug = re.sub(r"[^a-z0-9]+", "-", lead["business_name"].lower()).strip("-")
    vid = f"{slug}-{uuid.uuid4().hex[:4]}"
    first_cat = (lead.get("categories") or ["venue"])[0]
    cat = await one("select * from samarpana.categories where id = %s", (first_cat,))
    area = lead.get("district") or "Banashankari"
    vendor = {
        "id": vid, "name": lead["business_name"],
        "tagline": lead.get("message") or "New on Samarpana - full profile coming soon",
        "categories": lead.get("categories") or [], "district": area,
        "pincode": CITY_PINCODES.get(area, ""), "rating": 0, "reviews_count": 0, "years": 0, "response_time": "-",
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
        async with connection() as conn:
            locked = await one(
                "select status from samarpana.vendor_leads where id = %s for update",
                (lead_id,), conn=conn,
            )
            if locked["status"] == "approved":
                raise HTTPException(status_code=400, detail="This lead is already approved")
            await insert("vendors", vendor, conn=conn)
            await insert("users", user, conn=conn)
            await update("vendor_leads", "id", lead_id,
                         {"status": "approved", "vendor_id": vid, "approved_at": _now()}, conn=conn)
    except UniqueViolation as exc:
        raise HTTPException(status_code=400, detail="Could not create the vendor account (email may already be registered)") from exc
    return {"vendor_id": vid, "email": email, "temp_password": temp_password, "login_url": f"{os.environ.get('FRONTEND_URL', APP_URL)}/login"}
