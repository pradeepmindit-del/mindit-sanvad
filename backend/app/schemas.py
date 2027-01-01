from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .security import sanitize_digits, sanitize_url


class ORMBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Site Settings ----------
class SiteSettingOut(ORMBase):
    brand: str
    tagline: str
    whatsapp_number: str
    email: str
    phone_primary: str
    phone_secondary: str
    website: str
    hero_eyebrow: str
    hero_title: str
    hero_text: str
    hero_image: str
    stat_one_value: str
    stat_one_label: str
    stat_two_value: str
    stat_two_label: str
    stat_three_value: str
    stat_three_label: str
    about_text: str
    service_note: str
    stats_disclaimer: str
    updated_at: datetime | None = None


class SiteSettingUpdate(BaseModel):
    brand: str | None = Field(default=None, max_length=120)
    tagline: str | None = Field(default=None, max_length=200)
    whatsapp_number: str | None = Field(default=None, max_length=32)
    email: str | None = Field(default=None, max_length=200)
    phone_primary: str | None = Field(default=None, max_length=40)
    phone_secondary: str | None = Field(default=None, max_length=40)
    website: str | None = Field(default=None, max_length=200)
    hero_eyebrow: str | None = Field(default=None, max_length=160)
    hero_title: str | None = Field(default=None, max_length=240)
    hero_text: str | None = Field(default=None, max_length=2000)
    hero_image: str | None = Field(default=None, max_length=500)
    stat_one_value: str | None = Field(default=None, max_length=40)
    stat_one_label: str | None = Field(default=None, max_length=80)
    stat_two_value: str | None = Field(default=None, max_length=40)
    stat_two_label: str | None = Field(default=None, max_length=80)
    stat_three_value: str | None = Field(default=None, max_length=40)
    stat_three_label: str | None = Field(default=None, max_length=80)
    about_text: str | None = Field(default=None, max_length=4000)
    service_note: str | None = Field(default=None, max_length=1000)
    stats_disclaimer: str | None = Field(default=None, max_length=300)

    @field_validator("whatsapp_number")
    @classmethod
    def clean_wa(cls, v: str | None) -> str | None:
        if v is None:
            return None
        digits = sanitize_digits(v)
        if digits and (len(digits) < 7 or len(digits) > 16):
            raise ValueError("WhatsApp number must contain 7 to 16 digits with country code.")
        return digits

    @field_validator("hero_image")
    @classmethod
    def clean_hero_image(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return sanitize_url(v)


# ---------- Services ----------
class ServiceBase(BaseModel):
    slug: str | None = Field(default=None, max_length=100)
    title: str = Field(..., min_length=1, max_length=160)
    short_description: str = Field(default="", max_length=1000)
    hero_headline: str = Field(default="", max_length=240)
    hero_subtext: str = Field(default="", max_length=1500)
    full_description: str = Field(default="", max_length=4000)
    deliverables: list[str] = Field(default_factory=list)
    whatsapp_message: str = Field(default="", max_length=300)
    image_url: str = Field(default="", max_length=500)
    sort_order: int = 0
    is_active: bool = True

    @field_validator("image_url")
    @classmethod
    def clean_img(cls, v: str) -> str:
        return sanitize_url(v)

    @field_validator("deliverables")
    @classmethod
    def clean_deliverables(cls, v: list[str]) -> list[str]:
        return [item.strip() for item in v if item and item.strip()]


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    slug: str | None = Field(default=None, max_length=100)
    title: str | None = Field(default=None, min_length=1, max_length=160)
    short_description: str | None = Field(default=None, max_length=1000)
    hero_headline: str | None = Field(default=None, max_length=240)
    hero_subtext: str | None = Field(default=None, max_length=1500)
    full_description: str | None = Field(default=None, max_length=4000)
    deliverables: list[str] | None = None
    whatsapp_message: str | None = Field(default=None, max_length=300)
    image_url: str | None = Field(default=None, max_length=500)
    sort_order: int | None = None
    is_active: bool | None = None

    @field_validator("image_url")
    @classmethod
    def clean_img(cls, v: str | None) -> str | None:
        return None if v is None else sanitize_url(v)

    @field_validator("deliverables")
    @classmethod
    def clean_deliverables(cls, v: list[str] | None) -> list[str] | None:
        if v is None:
            return None
        return [item.strip() for item in v if item and item.strip()]


class ServiceOut(ORMBase):
    id: int
    slug: str
    title: str
    short_description: str
    hero_headline: str
    hero_subtext: str
    full_description: str
    deliverables: list[str]
    whatsapp_message: str
    image_url: str
    sort_order: int
    is_active: bool


# ---------- Industries ----------
class IndustryBase(BaseModel):
    slug: str | None = Field(default=None, max_length=100)
    title: str = Field(..., min_length=1, max_length=160)
    description: str = Field(default="", max_length=1000)
    image_url: str = Field(default="", max_length=500)
    target_service_slug: str = Field(default="", max_length=100)
    sort_order: int = 0
    is_active: bool = True

    @field_validator("image_url")
    @classmethod
    def clean_img(cls, v: str) -> str:
        return sanitize_url(v)


class IndustryCreate(IndustryBase):
    pass


class IndustryUpdate(BaseModel):
    slug: str | None = Field(default=None, max_length=100)
    title: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=1000)
    image_url: str | None = Field(default=None, max_length=500)
    target_service_slug: str | None = Field(default=None, max_length=100)
    sort_order: int | None = None
    is_active: bool | None = None

    @field_validator("image_url")
    @classmethod
    def clean_img(cls, v: str | None) -> str | None:
        return None if v is None else sanitize_url(v)


class IndustryOut(ORMBase):
    id: int
    slug: str
    title: str
    description: str
    image_url: str
    target_service_slug: str
    sort_order: int
    is_active: bool


# ---------- Portfolio ----------
class PortfolioBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    category: str = Field(..., min_length=1, max_length=100)
    client_name: str = Field(default="", max_length=160)
    description: str = Field(default="", max_length=2000)
    image_url: str = Field(default="", max_length=500)
    sort_order: int = 0
    is_active: bool = True

    @field_validator("image_url")
    @classmethod
    def clean_img(cls, v: str) -> str:
        return sanitize_url(v)


class PortfolioCreate(PortfolioBase):
    pass


class PortfolioUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    client_name: str | None = Field(default=None, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    image_url: str | None = Field(default=None, max_length=500)
    sort_order: int | None = None
    is_active: bool | None = None

    @field_validator("image_url")
    @classmethod
    def clean_img(cls, v: str | None) -> str | None:
        return None if v is None else sanitize_url(v)


class PortfolioOut(ORMBase):
    id: int
    title: str
    category: str
    client_name: str
    description: str
    image_url: str
    sort_order: int
    is_active: bool


# ---------- Enquiries ----------
EnquiryStatus = Literal["new", "contacted", "qualified", "closed"]


class EnquiryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    business_name: str = Field(default="", max_length=200)
    email: str = Field(default="", max_length=200)
    phone: str = Field(default="", max_length=40)
    market: str = Field(default="India", max_length=80)
    service_interest: str = Field(default="Social Media Management", max_length=160)
    message: str = Field(default="", max_length=3000)
    source: str = Field(default="website", max_length=80)


class EnquiryUpdate(BaseModel):
    status: EnquiryStatus | None = None
    notes: str | None = Field(default=None, max_length=3000)


class EnquiryOut(ORMBase):
    id: int
    name: str
    business_name: str
    email: str
    phone: str
    market: str
    service_interest: str
    message: str
    status: str
    notes: str
    source: str
    created_at: datetime
    updated_at: datetime


class EnquirySubmitResponse(BaseModel):
    ok: bool = True
    enquiry: EnquiryOut
    whatsapp_url: str = ""


# ---------- Auth & Uploads ----------
class LoginRequest(BaseModel):
    username: str = Field(default="admin", min_length=1, max_length=80)
    password: str = Field(..., min_length=1, max_length=200)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=200)
    new_password: str = Field(..., min_length=8, max_length=200)


class AdminMeOut(BaseModel):
    authenticated: bool
    username: str | None = None


class UploadedFileOut(ORMBase):
    id: int
    filename: str
    original_name: str
    mime_type: str
    size_bytes: int
    url: str
    created_at: datetime


class PublicSitePayload(BaseModel):
    settings: SiteSettingOut
    services: list[ServiceOut]
    industries: list[IndustryOut]
    portfolio: list[PortfolioOut]


class DashboardStats(BaseModel):
    services_count: int
    industries_count: int
    portfolio_count: int
    enquiries_total: int
    enquiries_new: int
    uploads_count: int
