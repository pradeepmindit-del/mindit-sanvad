from __future__ import annotations

import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Use an isolated SQLite DB & temp upload dir for tests
TEST_DIR = Path(__file__).resolve().parent / "_tmp"
TEST_DIR.mkdir(parents=True, exist_ok=True)
os.environ["DATABASE_URL"] = f"sqlite:///{(TEST_DIR / 'test_mindit.db').as_posix()}"
os.environ["UPLOAD_DIR"] = str(TEST_DIR / "uploads")
os.environ["ADMIN_PASSWORD"] = "TestSecret!123"
os.environ["SECRET_KEY"] = "test-secret-key"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    db_file = TEST_DIR / "test_mindit.db"
    if db_file.exists():
        db_file.unlink()
    with TestClient(app) as c:
        yield c


def test_health_and_public_site(client: TestClient):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    site = client.get("/api/site")
    assert site.status_code == 200
    body = site.json()
    assert body["settings"]["brand"] == "Mindit Sanvad"
    assert len(body["services"]) == 9
    assert len(body["industries"]) == 4
    assert len(body["portfolio"]) >= 4


def test_submit_enquiry_persists_and_builds_whatsapp_link(client: TestClient):
    r = client.post(
        "/api/enquiries",
        json={
            "name": "Aarav Mehta",
            "business_name": "Mehta Dental",
            "email": "aarav@example.com",
            "phone": "+91 9876543210",
            "market": "India",
            "service_interest": "Doctors & Clinic Marketing",
            "message": "Looking for monthly reels and social media.",
        },
    )
    assert r.status_code == 201
    data = r.json()
    assert data["ok"] is True
    assert data["enquiry"]["status"] == "new"
    assert data["whatsapp_url"].startswith("https://wa.me/")


def test_admin_endpoints_require_auth(client: TestClient):
    assert client.get("/api/admin/enquiries").status_code == 401
    assert client.put("/api/admin/site", json={"brand": "Hacked"}).status_code == 401
    assert client.get("/api/admin/me").json()["authenticated"] is False


def test_admin_login_crud_upload_and_logout(client: TestClient):
    # Wrong password fails
    bad = client.post("/api/admin/login", json={"username": "admin", "password": "wrong"})
    assert bad.status_code == 401

    # Valid login sets HttpOnly cookie
    ok = client.post("/api/admin/login", json={"username": "admin", "password": "TestSecret!123"})
    assert ok.status_code == 200
    assert ok.json()["authenticated"] is True
    assert client.get("/api/admin/me").json()["authenticated"] is True

    # Dashboard stats reflect seeded + submitted data
    dash = client.get("/api/admin/dashboard")
    assert dash.status_code == 200
    assert dash.json()["enquiries_total"] >= 1

    # Site settings update
    upd = client.put("/api/admin/site", json={"phone_primary": "+91 8625081924", "tagline": "Updated Tagline"})
    assert upd.status_code == 200
    assert upd.json()["tagline"] == "Updated Tagline"

    # Reject javascript: URL in image validation
    bad_url = client.post(
        "/api/admin/portfolio",
        json={"title": "Bad", "category": "Test", "image_url": "javascript:alert(1)"},
    )
    assert bad_url.status_code == 422

    # Service CRUD
    created = client.post(
        "/api/admin/services",
        json={"title": "SEO Audits", "short_description": "Technical SEO audits", "deliverables": ["Site crawl"]},
    )
    assert created.status_code == 201
    svc_id = created.json()["id"]
    svc_slug = created.json()["slug"]
    assert client.get(f"/api/services/{svc_slug}").status_code == 200
    assert client.put(f"/api/admin/services/{svc_id}", json={"title": "SEO & Audits"}).status_code == 200
    assert client.delete(f"/api/admin/services/{svc_id}").status_code == 200

    # Upload rejects fake image (spoofed MIME type)
    fake_upload = client.post(
        "/api/admin/upload",
        files={"image": ("evil.jpg", b"not really an image", "image/jpeg")},
    )
    assert fake_upload.status_code == 400

    # Upload accepts real minimal PNG magic bytes
    tiny_png = (
        b"\x89PNG\r\n\x1a\n"
        b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
        b"\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0\x00\x00\x03\x01\x01\x00\x18\xdd\x8d\xb0"
        b"\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    good_upload = client.post(
        "/api/admin/upload",
        files={"image": ("pixel.png", tiny_png, "image/png")},
    )
    assert good_upload.status_code == 201
    upload_id = good_upload.json()["id"]
    assert good_upload.json()["url"].startswith("/uploads/")
    assert client.get(good_upload.json()["url"]).status_code == 200
    assert client.delete(f"/api/admin/uploads/{upload_id}").status_code == 200

    # Enquiry status update & delete
    enquiries = client.get("/api/admin/enquiries").json()
    assert len(enquiries) >= 1
    enq_id = enquiries[0]["id"]
    patched = client.patch(f"/api/admin/enquiries/{enq_id}", json={"status": "contacted", "notes": "Called back"})
    assert patched.status_code == 200
    assert patched.json()["status"] == "contacted"

    # Logout revokes session in DB
    assert client.post("/api/admin/logout").status_code == 200
    assert client.get("/api/admin/me").json()["authenticated"] is False
    assert client.get("/api/admin/enquiries").status_code == 401
