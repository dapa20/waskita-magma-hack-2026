"""Koneksi basis data dan Base declarative SQLAlchemy."""

from __future__ import annotations

from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import get_settings


class Base(DeclarativeBase):
    pass


engine = create_engine(get_settings().database_url, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False, future=True)


def get_session() -> Generator[Session, None, None]:
    """Dependency FastAPI: satu sesi per request."""
    with SessionLocal() as session:
        yield session


def create_all() -> None:
    from . import models  # noqa: F401  (registrasi tabel ke metadata)

    Base.metadata.create_all(bind=engine)
