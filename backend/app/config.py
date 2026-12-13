"""Konfigurasi aplikasi WASKITA.

Semua kredensial dibaca dari environment variable / file .env (sisi server).
Tidak ada secret yang boleh ditulis di kode sumber.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = REPO_ROOT / "data"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    magma_base_url: str = "https://vsi.esdm.go.id/data"
    magma_app_id: str = ""
    magma_secret_key: str = ""

    database_url: str = "postgresql+psycopg://waskita:waskita@localhost:5432/waskita"

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        if not isinstance(v, str):
            return v
        url = v.strip()
        if url.startswith("postgres://"):
            url = "postgresql+psycopg://" + url[len("postgres://") :]
        elif url.startswith("postgresql://"):
            url = "postgresql+psycopg://" + url[len("postgresql://") :]
        parts = urlsplit(url)
        if parts.query:
            filtered = [(k, val) for k, val in parse_qsl(parts.query, keep_blank_values=True) if k != "channel_binding"]
            url = urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(filtered), parts.fragment))
        return url

    volcano_code: str = "MER"
    refresh_minutes: int = 30
    request_interval_seconds: float = 1.1
    login_cooldown_minutes: int = 60
    backfill_start: str = "2024-01-01"

    offline_mode: bool = False

    data_dir: Path = DATA_DIR

    @property
    def seed_dir(self) -> Path:
        return self.data_dir / "seed"

    def require_credentials(self) -> None:
        missing = [
            name
            for name, value in (
                ("MAGMA_APP_ID", self.magma_app_id),
                ("MAGMA_SECRET_KEY", self.magma_secret_key),
            )
            if not value
        ]
        if missing:
            raise RuntimeError(
                "Kredensial API belum diisi: " + ", ".join(missing) + ". Salin .env.example ke .env."
            )


@lru_cache
def get_settings() -> Settings:
    return Settings()
