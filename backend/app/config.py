from __future__ import annotations

from pathlib import Path
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[2]
BACKEND_ROOT = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(PROJECT_ROOT / ".env", BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Mindit Sanvad API"
    environment: str = "development"
    debug: bool = False

    # SQLite by default; set DATABASE_URL=postgresql://... for PostgreSQL
    database_url: str = f"sqlite:///{(BACKEND_ROOT / 'mindit.db').as_posix()}"

    # Security / Admin
    admin_username: str = "admin"
    admin_password: str = "ChangeMe!2026"
    secret_key: str = "dev-only-replace-with-long-random-secret"
    session_ttl_hours: int = 24
    cookie_name: str = "mindit_session"
    cookie_secure: bool = False

    # CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000"

    # Uploads
    upload_dir: str = str(BACKEND_ROOT / "uploads")
    max_upload_mb: int = 8

    # Optional override for WhatsApp number when seeding
    whatsapp_number: str = ""

    # Legacy JSON seed file
    seed_json_path: str = str(PROJECT_ROOT / "data" / "site.json")

    @field_validator("cors_origins")
    @classmethod
    def strip_origins(cls, v: str) -> str:
        return v.strip()

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def upload_path(self) -> Path:
        return Path(self.upload_dir).resolve()

    @property
    def max_upload_bytes(self) -> int:
        return max(1, self.max_upload_mb) * 1024 * 1024

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"


settings = Settings()
