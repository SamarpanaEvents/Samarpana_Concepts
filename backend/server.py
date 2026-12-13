from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Query
from pydantic import BaseModel, Field, ConfigDict, field_validator
from starlette.middleware.cors import CORSMiddleware

import os

from locations import CITY_PINCODES
from seed_data import SAMPLE_CATEGORIES, build_condolence_vendors, build_vendors

from db import connection, insert, one, query

app = FastAPI()
api_router = APIRouter(prefix="/api")


class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    title: str
    malayalam: str = ""
    kannada: str = ""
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
    await one("select 1 from samarpana.categories limit 1")
    return {"status": "ok"}


@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    docs = await query('select * from samarpana.categories order by "order" limit 50')
    return [Category(**c) for c in docs]


@api_router.get("/cities", response_model=List[str])
async def get_cities():
    return list(CITY_PINCODES)


@api_router.get("/vendors", response_model=List[Vendor])
async def get_vendors(
    category: Optional[str] = None,
    district: Optional[str] = None,
    q: Optional[str] = None,
    featured: Optional[bool] = None,
    limit: int = Query(60, ge=1, le=200),
    condolence: Optional[bool] = None,
    tradition: Optional[str] = None,
):
    filters = []
    params = []
    if condolence:
        filters.append("exists (select 1 from unnest(categories) tag where starts_with(tag, 'care:'))")
        if tradition and tradition.strip():
            filters.append(
                "exists (select 1 from unnest(categories) tag where starts_with(tag, 'tradition:') "
                "and strpos(lower(substr(tag, 11)), lower(%s)) > 0)"
            )
            params.append(tradition.strip())
    elif condolence is False:
        # Keep legacy uncategorized listings and vendors serving both occasions.
        filters.append(
            "(not exists (select 1 from unnest(categories) tag where starts_with(tag, 'care:')) "
            "or exists (select 1 from unnest(categories) tag "
            "where not starts_with(tag, 'care:') and not starts_with(tag, 'tradition:')))"
        )
    if category and category not in ("all", "all-categories"):
        filters.append("%s = any(categories)")
        params.append(category)
    if district and district not in ("all", "All Karnataka"):
        filters.append("district = %s")
        params.append(district)
    if featured is not None:
        filters.append("featured = %s")
        params.append(featured)
    if q and q.strip():
        filters.append("(" + " or ".join(
            f"strpos(lower({column}), lower(%s)) > 0"
            for column in ("name", "district", "pincode", "tagline")
        ) + ")")
        params.extend([q.strip()] * 4)
    where = " where " + " and ".join(filters) if filters else ""
    docs = await query(
        f"select * from samarpana.vendors{where} order by rating desc, id limit %s",
        [*params, limit],
    )
    return [Vendor(**d) for d in docs]


@api_router.get("/vendors/{vendor_id}", response_model=Vendor)
async def get_vendor(vendor_id: str):
    doc = await one("select * from samarpana.vendors where id = %s", (vendor_id,))
    if not doc:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return Vendor(**doc)


@app.on_event("startup")
async def startup():
    if os.environ.get("SAMARPANA_SEED_SAMPLE_DATA") != "true" and not os.environ.get("ADMIN_PASSWORD"):
        return
    from uuid import uuid4
    from security import hash_password

    async with connection() as conn:
        if os.environ.get("SAMARPANA_SEED_SAMPLE_DATA") == "true":
            if not await one("select 1 from samarpana.categories limit 1", conn=conn):
                for order, category in enumerate(SAMPLE_CATEGORIES):
                    await insert("categories", {**category, "order": order}, conn=conn, ignore_conflict=True)
            if not await one("select 1 from samarpana.vendors limit 1", conn=conn):
                for vendor in build_vendors():
                    await insert("vendors", vendor, conn=conn, ignore_conflict=True)
            demo_password = os.environ.get("SAMARPANA_DEMO_VENDOR_PASSWORD")
            demo_password_hash = hash_password(demo_password) if demo_password else None
            for vendor in build_condolence_vendors():
                await insert("vendors", vendor, conn=conn, ignore_conflict=True)
                if demo_password_hash:
                    await insert("users", {
                        "user_id": vendor["id"],
                        "email": f"{vendor['id']}@example.com",
                        "name": vendor["name"],
                        "role": "vendor",
                        "vendor_id": vendor["id"],
                        "password_hash": demo_password_hash,
                    }, conn=conn, ignore_conflict=True)

        admin_password = os.environ.get("ADMIN_PASSWORD")
        admin_email = os.environ.get("ADMIN_EMAIL", "concierge@samarpana.in").lower()
        if admin_password and not await one(
            "select 1 from samarpana.users where email = %s", (admin_email,), conn=conn
        ):
            await insert("users", {
                "user_id": f"user_{uuid4().hex[:12]}",
                "email": admin_email,
                "name": "Concierge Admin",
                "role": "admin",
                "password_hash": hash_password(admin_password),
            }, conn=conn, ignore_conflict=True)


from google_oauth import router as google_router  # noqa: E402
from routes_ext import router as ext_router  # noqa: E402

app.include_router(api_router)
app.include_router(ext_router)
app.include_router(google_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
