"""Model basis data WASKITA.

Desain: satu tabel per konsep, append-only untuk data yang berubah sepanjang waktu,
dan payload mentah API selalu disimpan agar bisa diaudit / dipakai mode offline.
"""

from __future__ import annotations

from datetime import date, datetime, timezone

from sqlalchemy import (
    Date,
    DateTime,
    Float,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.types import JSON

from .db import Base

JsonType = JSON().with_variant(JSONB, "postgresql")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ApiToken(Base):
    """Token bearer terakhir. Login dibatasi 1x/jam, jadi token disimpan & dipakai ulang."""

    __tablename__ = "api_token"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    token: Mapped[str] = mapped_column(Text, nullable=False)
    token_type: Mapped[str] = mapped_column(String(16), default="Bearer", nullable=False)
    expired_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    @property
    def is_expired(self) -> bool:
        if self.expired_at is None:
            return False
        expired = self.expired_at
        if expired.tzinfo is None:
            expired = expired.replace(tzinfo=timezone.utc)
        return utcnow() >= expired


class RawResponse(Base):
    """Audit trail setiap respons API MAGMA (juga sumber data untuk mode offline)."""

    __tablename__ = "raw_response"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    endpoint: Mapped[str] = mapped_column(String(255), nullable=False)
    params_hash: Mapped[str] = mapped_column(String(32), nullable=False)
    status_code: Mapped[int] = mapped_column(Integer, nullable=False)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    payload: Mapped[object] = mapped_column(JsonType, nullable=False)

    __table_args__ = (Index("ix_raw_response_endpoint_fetched", "endpoint", "fetched_at"),)


class VolcanoReport(Base):
    """Satu VAR (Volcano Activity Report) per baris. Teks gempa disimpan apa adanya."""

    __tablename__ = "volcano_report"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String(8), nullable=False)
    volcano_name: Mapped[str | None] = mapped_column(String(96))
    noticenumber: Mapped[str] = mapped_column(String(24), nullable=False)
    report_date: Mapped[date] = mapped_column(Date, nullable=False)
    report_ts: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    level: Mapped[int | None] = mapped_column(Integer)
    visual: Mapped[str | None] = mapped_column(Text)
    klimatologi: Mapped[str | None] = mapped_column(Text)
    gempa_raw: Mapped[object | None] = mapped_column(JsonType)
    rekomendasi: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    __table_args__ = (
        UniqueConstraint("code", "noticenumber", name="uq_volcano_report_code_notice"),
        Index("ix_volcano_report_code_date", "code", "report_date"),
    )


class SeismicSeries(Base):
    """Hasil parsing teks gempa: satu baris per (laporan, jenis gempa)."""

    __tablename__ = "seismic_series"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String(8), nullable=False)
    noticenumber: Mapped[str] = mapped_column(String(24), nullable=False)
    report_date: Mapped[date] = mapped_column(Date, nullable=False)
    quake_type: Mapped[str] = mapped_column(String(48), nullable=False)
    count: Mapped[int] = mapped_column(Integer, nullable=False)
    amp_min: Mapped[float | None] = mapped_column(Float)
    amp_max: Mapped[float | None] = mapped_column(Float)
    dur_min: Mapped[float | None] = mapped_column(Float)
    dur_max: Mapped[float | None] = mapped_column(Float)

    __table_args__ = (
        UniqueConstraint("code", "noticenumber", "quake_type", name="uq_seismic_code_notice_type"),
        Index("ix_seismic_code_date", "code", "report_date"),
    )


class ActivityLevel(Base):
    """Riwayat tingkat aktivitas resmi (append-only) beserta tanggal berlaku."""

    __tablename__ = "activity_level"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String(8), nullable=False)
    level: Mapped[int] = mapped_column(Integer, nullable=False)
    since_date: Mapped[date] = mapped_column(Date, nullable=False)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    __table_args__ = (
        UniqueConstraint("code", "level", "since_date", name="uq_activity_code_level_since"),
    )
