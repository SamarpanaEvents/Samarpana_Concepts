import asyncio
import re
from contextlib import suppress
from datetime import datetime, timezone
from logging import getLogger
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict, field_validator
from starlette.middleware.cors import CORSMiddleware

import os

from seed_data import SAMPLE_CATEGORIES, build_vendors

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

logger = getLogger(__name__)

app = FastAPI()
api_router = APIRouter(prefix="/api")


class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    title: str
    malayalam: str = ""
    count: str = ""
    icon: str = ""
    tag: str = ""
    image: str = ""
    blurb: str = ""


class Package(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    title: str
    price: float
    features: List[str] = []


class Review(BaseModel):
    model_config = ConfigDict(extra="ignore")
    author: str
    rating: float
    text: str


class Vendor(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    tagline: str = ""
    categories: List[str] = []
    district: str = ""
    pincode: str = ""
    rating: float = 0
    reviews_count: int = 0
    years: int = 0
    response_time: str = ""
    featured: bool = False
    verified: bool = False
    image: str = ""
    gallery: List[str] = []
    about: str = ""
    starting_price: float = 0
    packages: List[Package] = []
    reviews: List[Review] = []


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


def clean_doc(doc):
    doc.pop("_id", None)
    return doc


@api_router.get("/")
async def root():
    return {"message": "Samarpana Concepts API is live"}


@api_router.get("/health")
async def health():
    return {"status": "ok"}


@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    docs = await db.categories.find({}, {"_id": 0}).sort("order", 1).to_list(50)
    return [Category(**c) for c in docs]


@api_router.get("/cities", response_model=List[str])
async def get_cities():
    docs = await db.vendors.distinct("district")
    return sorted(docs)


@api_router.get("/vendors", response_model=List[Vendor])
async def get_vendors(
    category: Optional[str] = None,
    district: Optional[str] = None,
    q: Optional[str] = None,
    featured: Optional[bool] = None,
    limit: int = Query(60, ge=1, le=200),
):
    query = {}
    if category and category not in ("all", "all-categories"):
        query["categories"] = category
    if district and district not in ("all", "All Kerala"):
        query["district"] = district
    if featured is not None:
        query["featured"] = featured
    if q and q.strip():
        esc = re.escape(q.strip())
        rx = {"$regex": esc, "$options": "i"}
        query["$or"] = [{"name": rx}, {"district": rx}, {"pincode": rx}, {"tagline": rx}]
    docs = await db.vendors.find(query, {"_id": 0}).sort("rating", -1).limit(limit).to_list(limit)
    return [Vendor(**d) for d in docs]


@api_router.get("/vendors/{vendor_id}", response_model=Vendor)
async def get_vendor(vendor_id: str):
    doc = await db.vendors.find_one({"id": vendor_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return Vendor(**doc)


async def seed_if_empty():
    if await db.categories.count_documents({}) == 0:
        cats = [{**c, "order": i} for i, c in enumerate(SAMPLE_CATEGORIES)]
        await db.categories.insert_many(cats)
        logger.info("Seeded %d categories", len(cats))
    if await db.vendors.count_documents({}) == 0:
        vendors = build_vendors()
        await db.vendors.insert_many(vendors)
        logger.info("Seeded %d vendors", len(vendors))


async def seed_users():
    from uuid import uuid4

    from security import hash_password

    admin_email = os.environ.get("ADMIN_EMAIL", "concierge@samarpana.in")
    admin_password = os.environ.get("ADMIN_PASSWORD")
    if admin_password and await db.users.find_one({"email": admin_email}) is None:
        await db.users.insert_one({
            "user_id": f"user_{uuid4().hex[:12]}", "email": admin_email,
            "name": "Concierge Admin", "role": "admin",
            "password_hash": hash_password(admin_password),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded concierge admin")

    demos = [
        {"email": "family@demo.in", "password": "Demo@1234", "name": "Demo Family", "role": "family", "vendor_id": None},
        {"email": "vendor@demo.in", "password": "Vendor@1234", "name": "Sadya Supreme Caterers", "role": "vendor", "vendor_id": "sadya-supreme"},
    ]
    for d in demos:
        if await db.users.find_one({"email": d["email"]}) is None:
            await db.users.insert_one({
                "user_id": f"user_{uuid4().hex[:12]}", "email": d["email"], "name": d["name"],
                "role": d["role"], "vendor_id": d["vendor_id"],
                "password_hash": hash_password(d["password"]),
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
    logger.info("Seeded demo users (if missing)")


async def ensure_auth_indexes():
    try:
        await db.users.create_index("email", unique=True)
        await db.user_sessions.create_index("session_token")
        await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
        await db.login_attempts.create_index("identifier")
        await db.baskets.create_index("user_id", unique=True)
        await db.favorites.create_index("user_id", unique=True)
        await db.availability.create_index("vendor_id", unique=True)
    except Exception as exc:
        logger.error("ensure_auth_indexes: %s", exc)


@app.on_event("startup")
async def startup():
    await seed_if_empty()
    await seed_users()
    await ensure_auth_indexes()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()


from routes_ext import router as ext_router  # noqa: E402

app.include_router(api_router)
app.include_router(ext_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
