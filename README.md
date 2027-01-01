# Mindit Sanvad — Full-Stack Website (FastAPI + SQLAlchemy + React/Vite)

Modern full-stack agency website for **Mindit Sanvad** (*"Explore your Business with Us!"*), serving India & UAE.

## Tech Stack
- **Backend:** FastAPI + SQLAlchemy 2.0 + Pydantic v2 (`backend/`)
- **Database:** SQLite by default (`backend/mindit.db`), PostgreSQL-ready via `DATABASE_URL`
- **Frontend:** React 18 + Vite + React Router (`frontend/`, powered by Node.js)
- **Auth & Media:** Salted `scrypt` password hashing, DB-backed revocable HttpOnly session cookies, login rate limiting, magic-byte image upload validation

## Project Structure
```text
mindit-sanvad-main/
├── backend/
│   ├── app/
│   │   ├── config.py        # pydantic-settings (.env support)
│   │   ├── database.py      # SQLAlchemy 2.0 engine & session
│   │   ├── models.py        # SiteSetting, Service, Industry, PortfolioItem, LeadEnquiry, AdminUser, AdminSession, UploadedFile
│   │   ├── schemas.py       # Pydantic v2 validation schemas
│   │   ├── security.py      # scrypt hashing, DB sessions, rate limiter, magic-byte image check
│   │   ├── seed.py          # Idempotent DB seeder (imports data/site.json)
│   │   └── main.py          # FastAPI routes, security headers, /uploads, optional SPA serving
│   ├── tests/test_api.py    # End-to-end API tests
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api.js
│   │   ├── context/SiteContext.jsx
│   │   ├── components/      # Layout (dropdown nav + unified footer + WA float), EnquiryForm
│   │   └── pages/           # Home, ServiceDetail, About, Portfolio, Contact, Privacy, Admin
│   ├── package.json
│   └── vite.config.js       # Proxies /api & /uploads to FastAPI (:8000)
├── data/site.json           # Initial seed data source
├── .env.example
└── start.ps1                # Starts both FastAPI and Vite dev servers
```

## Quick Start (Local Development)

### 1. Backend (FastAPI + SQLAlchemy)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs are available at `http://localhost:8000/docs`.

### 2. Frontend (Node.js + React + Vite)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` for the website and `http://localhost:5173/admin` for the CMS & Lead Manager.

Or run both together with:
```powershell
.\start.ps1
```

## Default Admin Login (Local Dev)
- **Username:** `admin`
- **Password:** `ChangeMe!2026` (or the `ADMIN_PASSWORD` set in `.env`)

Change the password immediately via `.env` or inside **Admin → Security**.

## Key Features & Fixes Over v1
- **Full Database Persistence:** All site settings, services, industries, portfolio projects, client enquiries, uploaded media metadata and admin sessions live in SQLAlchemy.
- **Lead Storage + WhatsApp:** Every enquiry is saved to the DB with status tracking (`new` / `contacted` / `qualified` / `closed`) and internal notes, plus returns a prefilled WhatsApp link.
- **Complete Admin CRUD:** Add, edit, reorder, toggle visibility and delete Services, Industries, Portfolio items, Enquiries and Uploaded Images.
- **Fixed Bugs & Gaps:** Resolved duplicate `#industries` ID bug, missing `uploads/` ENOENT crash, `.env` loading, hardcoded contact/footer values, missing service pages in contact dropdown, inconsistent subpage templates, missing mobile menus, missing Privacy page, and weak default auth/upload checks.
- **Unified Service Pages:** Dynamic `/services/:slug` renders all 8 services (including *Doctors & Clinic Marketing*) with a consistent hero, deliverables list, 4-step process section, CTA banner, and WhatsApp integration.
- **Legacy URL Redirects:** Old `.html` links (`/about.html`, `/social-media.html`, etc.) redirect automatically to the new React routes.

## Switching to PostgreSQL in Production
1. Uncomment `psycopg2-binary` in `backend/requirements.txt` and install it.
2. Set `DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME`.
3. Set `ENVIRONMENT=production`, `COOKIE_SECURE=true`, strong `ADMIN_PASSWORD` and `SECRET_KEY`.
4. Build the frontend (`cd frontend && npm run build`). FastAPI automatically serves `frontend/dist` and `/uploads` from a single server!

## Run Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
