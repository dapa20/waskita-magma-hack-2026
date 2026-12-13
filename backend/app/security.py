"""Middleware keamanan dan utilitas validasi.

Lapisan ini melindungi aplikasi demo tanpa mengubah data kebencanaan:
  * header keamanan standar (CSP, nosniff, frame, referrer, permissions)
  * pembatas laju sederhana per IP untuk mencegah penyalahgunaan endpoint
  * penolakan metode/ukuran body yang tidak wajar pada jalur API
  * validasi kode gunung api terhadap daftar yang benar-benar ada di basis data
"""

from __future__ import annotations

import time
from collections import deque
from dataclasses import dataclass

from fastapi import HTTPException, Request, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import VolcanoReport

MAX_BODY_BYTES = 1_048_576  # 1 MB; aplikasi ini hanya menerima GET tanpa body.
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Menambahkan header keamanan pada setiap respons."""

    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        headers = response.headers
        headers.setdefault("X-Content-Type-Options", "nosniff")
        headers.setdefault("X-Frame-Options", "DENY")
        headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        headers.setdefault("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
        headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
        headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; "
            "img-src 'self' data: https://*.esdm.go.id https://*.vsi.esdm.go.id; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; "
            "font-src 'self' https://fonts.gstatic.com; "
            "script-src 'self' https://cdn.jsdelivr.net; "
            "connect-src 'self'; "
            "frame-src https://*.earthengine.app; "
            "frame-ancestors 'none'; "
            "base-uri 'self'; "
            "form-action 'self'",
        )
        if request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https":
            headers.setdefault(
                "Strict-Transport-Security", "max-age=31536000; includeSubDomains"
            )
        return response


@dataclass
class _Bucket:
    hits: deque[float]
    limit: int
    window: float


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Pembatas laju per IP pada jalur /api (default 120 permintaan/menit).

    In-memory dan cukup untuk demo satu instans; bukan pengganti pembatas di
    reverse proxy produksi.
    """

    def __init__(self, app, limit: int = 120, window_seconds: float = 60.0) -> None:
        super().__init__(app)
        self.limit = limit
        self.window = window_seconds
        self._buckets: dict[str, _Bucket] = {}

    def _client_ip(self, request: Request) -> str:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.client.host if request.client else "unknown"

    async def dispatch(self, request: Request, call_next) -> Response:
        if not request.url.path.startswith("/api"):
            return await call_next(request)

        now = time.monotonic()
        ip = self._client_ip(request)
        bucket = self._buckets.get(ip)
        if bucket is None:
            bucket = _Bucket(hits=deque(), limit=self.limit, window=self.window)
            self._buckets[ip] = bucket

        while bucket.hits and now - bucket.hits[0] > self.window:
            bucket.hits.popleft()

        if len(bucket.hits) >= bucket.limit:
            retry_after = max(1, int(self.window - (now - bucket.hits[0])))
            return Response(
                content='{"detail":"Terlalu banyak permintaan. Coba lagi sebentar."}',
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                media_type="application/json",
                headers={"Retry-After": str(retry_after)},
            )

        bucket.hits.append(now)

        # Bersihkan bucket lama agar memori tidak tumbuh tanpa batas.
        if len(self._buckets) > 2048:
            for key in [k for k, b in self._buckets.items() if not b.hits]:
                self._buckets.pop(key, None)

        return await call_next(request)


class ApiGuardMiddleware(BaseHTTPMiddleware):
    """Menolak metode non-aman dan body besar pada jalur /api."""

    async def dispatch(self, request: Request, call_next) -> Response:
        if request.url.path.startswith("/api"):
            if request.method not in SAFE_METHODS:
                return Response(
                    content='{"detail":"Metode tidak diizinkan."}',
                    status_code=status.HTTP_405_METHOD_NOT_ALLOWED,
                    media_type="application/json",
                    headers={"Allow": "GET, HEAD, OPTIONS"},
                )
            length = request.headers.get("content-length")
            if length and length.isdigit() and int(length) > MAX_BODY_BYTES:
                return Response(
                    content='{"detail":"Body permintaan terlalu besar."}',
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    media_type="application/json",
                )
        return await call_next(request)


def known_volcano_codes(session: Session) -> set[str]:
    rows = session.execute(select(VolcanoReport.code).distinct()).all()
    return {row[0].upper() for row in rows if row[0]}


def resolve_volcano_code(session: Session, requested: str | None, default: str) -> str:
    """Validasi kode gunung api; tolak kode yang tidak ada di basis data."""
    code = (requested or default).strip().upper()
    if not code.isalnum() or len(code) > 8:
        raise HTTPException(status_code=400, detail="Kode gunung api tidak valid.")
    if code not in known_volcano_codes(session):
        raise HTTPException(
            status_code=404,
            detail=f"Data untuk kode gunung api '{code}' tidak tersedia.",
        )
    return code
