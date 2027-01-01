from __future__ import annotations

import mimetypes
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

# Ensure modern image MIME types are registered (especially on Windows)
mimetypes.add_type("image/avif", ".avif")
mimetypes.add_type("image/webp", ".webp")

from fastapi import Depends, FastAPI, File, HTTPException, Query, Request, Response, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .config import PROJECT_ROOT, settings
from .database import Base, SessionLocal, engine, get_db
from .models import (
    AdminUser,
    Industry,
    LeadEnquiry,
    PortfolioItem,
    Service,
    SiteSetting,
    UploadedFile,
)
from .schemas import (
    AdminMeOut,
    ChangePasswordRequest,
    DashboardStats,
    EnquiryCreate,
    EnquiryOut,
    EnquirySubmitResponse,
    EnquiryUpdate,
    IndustryCreate,
    IndustryOut,
    IndustryUpdate,
    LoginRequest,
    PortfolioCreate,
    PortfolioOut,
    PortfolioUpdate,
    PublicSitePayload,
    ServiceCreate,
    ServiceOut,
    ServiceUpdate,
    SiteSettingOut,
    SiteSettingUpdate,
    UploadedFileOut,
)
from .security import (
    build_whatsapp_url,
    check_login_rate_limit,
    clear_login_failures,
    create_session,
    detect_image_type,
    get_current_admin,
    hash_password,
    record_login_failure,
    revoke_session,
    slugify,
    verify_password,
)
from .seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.upload_path.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version="2.0.0",
    lifespan=lifespan,
)

# Ensure uploads dir exists before mounting StaticFiles
settings.upload_path.mkdir(parents=True, exist_ok=True)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.url.path.startswith("/images/") or request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-cache"
    return response


app.mount("/uploads", StaticFiles(directory=str(settings.upload_path)), name="uploads")

# Serve editable local images folder directly so manual file replacements show live immediately
LOCAL_IMAGES_DIR = PROJECT_ROOT / "frontend" / "public" / "images"
LOCAL_IMAGES_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/images", StaticFiles(directory=str(LOCAL_IMAGES_DIR)), name="images")


def _get_site_settings(db: Session) -> SiteSetting:
    site = db.get(SiteSetting, 1)
    if not site:
        seed_database(db)
        site = db.get(SiteSetting, 1)
    return site


def _unique_slug(db: Session, model, desired: str, exclude_id: int | None = None) -> str:
    base = slugify(desired)
    candidate = base
    counter = 2
    while True:
        stmt = select(model).where(model.slug == candidate)
        if exclude_id is not None:
            stmt = stmt.where(model.id != exclude_id)
        if not db.scalar(stmt):
            return candidate
        candidate = f"{base}-{counter}"
        counter += 1


# ============================================================
# Health & Public Endpoints
# ============================================================
@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(select(1))
    return {"status": "ok", "database": "connected", "environment": settings.environment}


@app.get("/api/site", response_model=PublicSitePayload)
def get_public_site(db: Session = Depends(get_db)):
    site = _get_site_settings(db)
    services = list(
        db.scalars(select(Service).where(Service.is_active.is_(True)).order_by(Service.sort_order, Service.id))
    )
    industries = list(
        db.scalars(select(Industry).where(Industry.is_active.is_(True)).order_by(Industry.sort_order, Industry.id))
    )
    portfolio = list(
        db.scalars(
            select(PortfolioItem).where(PortfolioItem.is_active.is_(True)).order_by(PortfolioItem.sort_order, PortfolioItem.id)
        )
    )
    return PublicSitePayload(settings=site, services=services, industries=industries, portfolio=portfolio)


@app.get("/api/clients")
def list_client_logos():
    clients_dir = LOCAL_IMAGES_DIR / "clients"
    if not clients_dir.exists():
        return []
    allowed_exts = {".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg"}
    items = []
    for f in sorted(clients_dir.iterdir(), key=lambda p: p.name.lower()):
        if f.is_file() and f.suffix.lower() in allowed_exts:
            label = f.stem.replace("-", " ").replace("_", " ").strip().title()
            items.append({"name": label, "url": f"/images/clients/{f.name}"})
    return items


@app.get("/api/services", response_model=list[ServiceOut])
def list_public_services(db: Session = Depends(get_db)):
    return list(
        db.scalars(select(Service).where(Service.is_active.is_(True)).order_by(Service.sort_order, Service.id))
    )


@app.get("/api/services/{slug}", response_model=ServiceOut)
def get_public_service(slug: str, db: Session = Depends(get_db)):
    svc = db.scalar(select(Service).where(Service.slug == slug, Service.is_active.is_(True)))
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found.")
    return svc


@app.get("/api/industries", response_model=list[IndustryOut])
def list_public_industries(db: Session = Depends(get_db)):
    return list(
        db.scalars(select(Industry).where(Industry.is_active.is_(True)).order_by(Industry.sort_order, Industry.id))
    )


@app.get("/api/portfolio", response_model=list[PortfolioOut])
def list_public_portfolio(category: str | None = None, db: Session = Depends(get_db)):
    stmt = select(PortfolioItem).where(PortfolioItem.is_active.is_(True))
    if category and category.lower() != "all":
        stmt = stmt.where(func.lower(PortfolioItem.category) == category.lower())
    return list(db.scalars(stmt.order_by(PortfolioItem.sort_order, PortfolioItem.id)))


@app.post("/api/enquiries", response_model=EnquirySubmitResponse, status_code=status.HTTP_201_CREATED)
def submit_enquiry(payload: EnquiryCreate, db: Session = Depends(get_db)):
    enquiry = LeadEnquiry(
        name=payload.name.strip(),
        business_name=payload.business_name.strip(),
        email=payload.email.strip(),
        phone=payload.phone.strip(),
        market=payload.market.strip() or "India",
        service_interest=payload.service_interest.strip() or "Social Media Management",
        message=payload.message.strip(),
        source=payload.source.strip() or "website",
        status="new",
    )
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)

    site = _get_site_settings(db)
    wa_text = (
        f"Hello {site.brand}, I would like to enquire.\n"
        f"Name: {enquiry.name}\n"
        f"Business: {enquiry.business_name or '-'}\n"
        f"Email: {enquiry.email or '-'}\n"
        f"Phone: {enquiry.phone or '-'}\n"
        f"Market: {enquiry.market}\n"
        f"Service: {enquiry.service_interest}\n"
        f"Message: {enquiry.message or '-'}"
    )
    wa_url = build_whatsapp_url(site.whatsapp_number, wa_text)
    return EnquirySubmitResponse(ok=True, enquiry=enquiry, whatsapp_url=wa_url)


# ============================================================
# Admin Authentication
# ============================================================
@app.post("/api/admin/login", response_model=AdminMeOut)
def admin_login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    check_login_rate_limit(client_ip)

    admin = db.scalar(select(AdminUser).where(AdminUser.username == payload.username.strip()))
    if not admin or not verify_password(payload.password, admin.password_hash):
        record_login_failure(client_ip)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password.")

    clear_login_failures(client_ip)
    raw_token, _expires_at = create_session(db, admin)
    response.set_cookie(
        key=settings.cookie_name,
        value=raw_token,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        max_age=settings.session_ttl_hours * 3600,
        path="/",
    )
    return AdminMeOut(authenticated=True, username=admin.username)


@app.post("/api/admin/logout")
def admin_logout(request: Request, response: Response, db: Session = Depends(get_db)):
    revoke_session(db, request.cookies.get(settings.cookie_name))
    response.delete_cookie(key=settings.cookie_name, path="/")
    return {"ok": True}


@app.get("/api/admin/me", response_model=AdminMeOut)
def admin_me(request: Request, db: Session = Depends(get_db)):
    try:
        admin = get_current_admin(request, db)
        return AdminMeOut(authenticated=True, username=admin.username)
    except HTTPException:
        return AdminMeOut(authenticated=False, username=None)


@app.post("/api/admin/change-password")
def change_password(
    payload: ChangePasswordRequest,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, admin.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    admin.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"ok": True, "message": "Password updated successfully."}


# ============================================================
# Admin Dashboard & Site Settings
# ============================================================
@app.get("/api/admin/dashboard", response_model=DashboardStats)
def admin_dashboard(_admin: AdminUser = Depends(get_current_admin), db: Session = Depends(get_db)):
    return DashboardStats(
        services_count=db.scalar(select(func.count(Service.id))) or 0,
        industries_count=db.scalar(select(func.count(Industry.id))) or 0,
        portfolio_count=db.scalar(select(func.count(PortfolioItem.id))) or 0,
        enquiries_total=db.scalar(select(func.count(LeadEnquiry.id))) or 0,
        enquiries_new=db.scalar(select(func.count(LeadEnquiry.id)).where(LeadEnquiry.status == "new")) or 0,
        uploads_count=db.scalar(select(func.count(UploadedFile.id))) or 0,
    )


@app.put("/api/admin/site", response_model=SiteSettingOut)
def update_site_settings(
    payload: SiteSettingUpdate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    site = _get_site_settings(db)
    updates = payload.model_dump(exclude_unset=True)
    for key, value in updates.items():
        if value is not None:
            setattr(site, key, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(site)
    return site


# ============================================================
# Admin Services CRUD
# ============================================================
@app.get("/api/admin/services", response_model=list[ServiceOut])
def admin_list_services(_admin: AdminUser = Depends(get_current_admin), db: Session = Depends(get_db)):
    return list(db.scalars(select(Service).order_by(Service.sort_order, Service.id)))


@app.post("/api/admin/services", response_model=ServiceOut, status_code=status.HTTP_201_CREATED)
def admin_create_service(
    payload: ServiceCreate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    data = payload.model_dump()
    data["slug"] = _unique_slug(db, Service, data.get("slug") or data["title"])
    svc = Service(**data)
    db.add(svc)
    db.commit()
    db.refresh(svc)
    return svc


@app.put("/api/admin/services/{service_id}", response_model=ServiceOut)
def admin_update_service(
    service_id: int,
    payload: ServiceUpdate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    svc = db.get(Service, service_id)
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found.")
    updates = payload.model_dump(exclude_unset=True)
    if "slug" in updates and updates["slug"]:
        updates["slug"] = _unique_slug(db, Service, updates["slug"], exclude_id=service_id)
    for k, v in updates.items():
        setattr(svc, k, v)
    db.commit()
    db.refresh(svc)
    return svc


@app.delete("/api/admin/services/{service_id}")
def admin_delete_service(
    service_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    svc = db.get(Service, service_id)
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found.")
    db.delete(svc)
    db.commit()
    return {"ok": True}


# ============================================================
# Admin Industries CRUD
# ============================================================
@app.get("/api/admin/industries", response_model=list[IndustryOut])
def admin_list_industries(_admin: AdminUser = Depends(get_current_admin), db: Session = Depends(get_db)):
    return list(db.scalars(select(Industry).order_by(Industry.sort_order, Industry.id)))


@app.post("/api/admin/industries", response_model=IndustryOut, status_code=status.HTTP_201_CREATED)
def admin_create_industry(
    payload: IndustryCreate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    data = payload.model_dump()
    data["slug"] = _unique_slug(db, Industry, data.get("slug") or data["title"])
    item = Industry(**data)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.put("/api/admin/industries/{industry_id}", response_model=IndustryOut)
def admin_update_industry(
    industry_id: int,
    payload: IndustryUpdate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = db.get(Industry, industry_id)
    if not item:
        raise HTTPException(status_code=404, detail="Industry not found.")
    updates = payload.model_dump(exclude_unset=True)
    if "slug" in updates and updates["slug"]:
        updates["slug"] = _unique_slug(db, Industry, updates["slug"], exclude_id=industry_id)
    for k, v in updates.items():
        setattr(item, k, v)
    db.commit()
    db.refresh(item)
    return item


@app.delete("/api/admin/industries/{industry_id}")
def admin_delete_industry(
    industry_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = db.get(Industry, industry_id)
    if not item:
        raise HTTPException(status_code=404, detail="Industry not found.")
    db.delete(item)
    db.commit()
    return {"ok": True}


# ============================================================
# Admin Portfolio CRUD
# ============================================================
@app.get("/api/admin/portfolio", response_model=list[PortfolioOut])
def admin_list_portfolio(_admin: AdminUser = Depends(get_current_admin), db: Session = Depends(get_db)):
    return list(db.scalars(select(PortfolioItem).order_by(PortfolioItem.sort_order, PortfolioItem.id)))


@app.post("/api/admin/portfolio", response_model=PortfolioOut, status_code=status.HTTP_201_CREATED)
def admin_create_portfolio(
    payload: PortfolioCreate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = PortfolioItem(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.put("/api/admin/portfolio/{item_id}", response_model=PortfolioOut)
def admin_update_portfolio(
    item_id: int,
    payload: PortfolioUpdate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = db.get(PortfolioItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Portfolio item not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    db.commit()
    db.refresh(item)
    return item


@app.delete("/api/admin/portfolio/{item_id}")
def admin_delete_portfolio(
    item_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = db.get(PortfolioItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Portfolio item not found.")
    db.delete(item)
    db.commit()
    return {"ok": True}


# ============================================================
# Admin Enquiries (CRM-lite)
# ============================================================
@app.get("/api/admin/enquiries", response_model=list[EnquiryOut])
def admin_list_enquiries(
    status_filter: str | None = Query(default=None, alias="status"),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    stmt = select(LeadEnquiry)
    if status_filter and status_filter != "all":
        stmt = stmt.where(LeadEnquiry.status == status_filter)
    return list(db.scalars(stmt.order_by(LeadEnquiry.created_at.desc(), LeadEnquiry.id.desc())))


@app.patch("/api/admin/enquiries/{enquiry_id}", response_model=EnquiryOut)
def admin_update_enquiry(
    enquiry_id: int,
    payload: EnquiryUpdate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    enq = db.get(LeadEnquiry, enquiry_id)
    if not enq:
        raise HTTPException(status_code=404, detail="Enquiry not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(enq, k, v)
    db.commit()
    db.refresh(enq)
    return enq


@app.delete("/api/admin/enquiries/{enquiry_id}")
def admin_delete_enquiry(
    enquiry_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    enq = db.get(LeadEnquiry, enquiry_id)
    if not enq:
        raise HTTPException(status_code=404, detail="Enquiry not found.")
    db.delete(enq)
    db.commit()
    return {"ok": True}


# ============================================================
# Admin Image Uploads (magic-byte validated)
# ============================================================
@app.post("/api/admin/upload", response_model=UploadedFileOut, status_code=status.HTTP_201_CREATED)
async def admin_upload_image(
    image: UploadFile = File(...),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    data = await image.read(settings.max_upload_bytes + 1)
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds max size of {settings.max_upload_mb} MB.",
        )

    detected = detect_image_type(data)
    if not detected:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image file. Upload a valid JPG, PNG, WEBP or GIF image.",
        )
    mime_type, ext = detected
    filename = f"{uuid.uuid4().hex}{ext}"
    dest = (settings.upload_path / filename).resolve()
    if settings.upload_path not in dest.parents:
        raise HTTPException(status_code=400, detail="Invalid upload path.")

    settings.upload_path.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)

    record = UploadedFile(
        filename=filename,
        original_name=(image.filename or filename)[:255],
        mime_type=mime_type,
        size_bytes=len(data),
        url=f"/uploads/{filename}",
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@app.get("/api/admin/uploads", response_model=list[UploadedFileOut])
def admin_list_uploads(_admin: AdminUser = Depends(get_current_admin), db: Session = Depends(get_db)):
    return list(db.scalars(select(UploadedFile).order_by(UploadedFile.created_at.desc())))


@app.delete("/api/admin/uploads/{upload_id}")
def admin_delete_upload(
    upload_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    rec = db.get(UploadedFile, upload_id)
    if not rec:
        raise HTTPException(status_code=404, detail="File not found.")
    file_path = (settings.upload_path / rec.filename).resolve()
    if settings.upload_path in file_path.parents and file_path.exists():
        file_path.unlink(missing_ok=True)
    db.delete(rec)
    db.commit()
    return {"ok": True}


# ============================================================
# Production SPA static serving (when frontend/dist exists)
# ============================================================
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path.startswith("uploads/"):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = (FRONTEND_DIST / full_path).resolve()
        if FRONTEND_DIST.resolve() in candidate.parents and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
