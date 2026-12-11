"""Klien API MAGMA (sisi server).

Aturan Ketentuan Teknis & Keamanan yang diwujudkan di kelas ini:
  * login maksimal 1x/jam per kredensial  -> token di-cache di DB + guard cooldown
  * token dipakai ulang sampai kedaluwarsa -> tabel api_token
  * dilarang polling < 3 detik            -> throttle global antar request
  * respons 429 dihormati                 -> baca Retry-After, tidur sekali, tanpa loop
  * respons mentah disimpan               -> tabel raw_response (audit + mode offline)
"""

from __future__ import annotations

import hashlib
import json
import time
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import Settings, get_settings
from ..models import ApiToken, RawResponse


class MagmaError(RuntimeError):
    """Kesalahan penggunaan API MAGMA (offline, cooldown, rate limit, respons error)."""


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _parse_utc(value: Any) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed


class MagmaClient:
    def __init__(self, session: Session, settings: Settings | None = None) -> None:
        self.session = session
        self.settings = settings or get_settings()
        self._last_request_at: float | None = None
        self.http = httpx.Client(
            base_url=self.settings.magma_base_url,
            timeout=httpx.Timeout(30.0, connect=10.0),
            headers={
                "Accept": "application/json",
                "User-Agent": "WASKITA/0.1 (MAGMA API Hackathon 2026)",
            },
        )

    def __enter__(self) -> "MagmaClient":
        return self

    def __exit__(self, *exc: object) -> None:
        self.close()

    def close(self) -> None:
        self.http.close()

    # ------------------------------------------------------------------ token
    def current_token(self) -> ApiToken | None:
        return self.session.scalars(
            select(ApiToken).order_by(ApiToken.fetched_at.desc())
        ).first()

    def _cooldown_active(self, token: ApiToken | None) -> bool:
        if token is None:
            return False
        fetched = token.fetched_at
        if fetched.tzinfo is None:
            fetched = fetched.replace(tzinfo=timezone.utc)
        return (_utcnow() - fetched) < timedelta(minutes=self.settings.login_cooldown_minutes)

    def login(self, force: bool = False) -> ApiToken:
        if self.settings.offline_mode:
            raise MagmaError("OFFLINE_MODE aktif: login ke API MAGMA dinonaktifkan.")
        self.settings.require_credentials()

        existing = self.current_token()
        if existing is not None and not force:
            if not existing.is_expired:
                return existing
            if self._cooldown_active(existing):
                raise MagmaError(
                    "Token kedaluwarsa tetapi login terakhir kurang dari "
                    f"{self.settings.login_cooldown_minutes} menit lalu. "
                    "Login dibatasi 1x/jam; tunggu jendela berikutnya."
                )

        response = self._post_login()
        if response.status_code == 429:
            self._respect_retry_after(response)
            response = self._post_login()
        if response.status_code != 200:
            raise MagmaError(
                f"Login gagal ({response.status_code}): {response.text[:300]}"
            )

        body = response.json()
        token = ApiToken(
            token=body["token"],
            token_type=body.get("type", "Bearer"),
            expired_at=_parse_utc(body.get("expired_at")),
            fetched_at=_utcnow(),
        )
        self.session.add(token)
        self.session.commit()
        return token

    def _post_login(self) -> httpx.Response:
        self._throttle()
        return self.http.post(
            "/api/login/stakeholder",
            params={
                "app_id": self.settings.magma_app_id,
                "secret_key": self.settings.magma_secret_key,
            },
        )

    # -------------------------------------------------------------------- GET
    def get(
        self,
        path: str,
        params: dict[str, Any] | None = None,
        *,
        use_auth: bool = True,
        save: bool = True,
    ) -> Any:
        if self.settings.offline_mode:
            raise MagmaError("OFFLINE_MODE aktif: permintaan ke API MAGMA dinonaktifkan.")
        if not path.startswith("/"):
            path = "/" + path

        token: ApiToken | None = None
        if use_auth:
            token = self.current_token()
            if token is None or token.is_expired:
                token = self.login()

        response = self._request_with_retry(path, params, token)

        if response.status_code == 401 and use_auth:
            if self._cooldown_active(self.current_token()):
                raise MagmaError(
                    "Token ditolak (401) tetapi login terakhir <1 jam. "
                    "Tidak melakukan login ulang agar tidak melanggar batas 1x/jam."
                )
            token = self.login(force=True)
            response = self._request_with_retry(path, params, token)

        if response.status_code == 429:
            self._respect_retry_after(response)
            response = self._request_with_retry(path, params, token)

        if response.status_code >= 400:
            raise MagmaError(
                f"GET {path} gagal ({response.status_code}): {response.text[:300]}"
            )

        payload = response.json()
        if save:
            self._save_raw(path, params, response.status_code, payload)
        return payload

    def _request(
        self, path: str, params: dict[str, Any] | None, token: ApiToken | None
    ) -> httpx.Response:
        headers: dict[str, str] = {}
        if token is not None:
            headers["Authorization"] = f"{token.token_type} {token.token}"
        self._throttle()
        return self.http.get(path, params=params or {}, headers=headers)

    def _request_with_retry(
        self,
        path: str,
        params: dict[str, Any] | None,
        token: ApiToken | None,
        attempts: int = 3,
    ) -> httpx.Response:
        """Ulangi error server (5xx) / gangguan jaringan dengan backoff singkat.

        Bukan polling: jeda bertambah (2s, 4s) dan jumlah percobaan dibatasi.
        """
        last_error: Exception | None = None
        for attempt in range(attempts):
            try:
                response = self._request(path, params, token)
            except httpx.TransportError as exc:
                last_error = exc
                if attempt < attempts - 1:
                    time.sleep(2 * (attempt + 1))
                continue
            if response.status_code < 500 or attempt == attempts - 1:
                return response
            time.sleep(2 * (attempt + 1))
        raise MagmaError(f"GET {path} gagal setelah {attempts} percobaan: {last_error}")

    # ------------------------------------------------------------------ utils
    def _throttle(self) -> None:
        if self._last_request_at is not None:
            elapsed = time.monotonic() - self._last_request_at
            remaining = self.settings.request_interval_seconds - elapsed
            if remaining > 0:
                time.sleep(remaining)
        self._last_request_at = time.monotonic()

    def _respect_retry_after(self, response: httpx.Response) -> None:
        raw = response.headers.get("Retry-After", "60")
        try:
            seconds = float(raw)
        except (TypeError, ValueError):
            seconds = 60.0
        time.sleep(max(1.0, min(seconds, 300.0)))

    def _save_raw(
        self,
        path: str,
        params: dict[str, Any] | None,
        status_code: int,
        payload: Any,
    ) -> None:
        canonical = json.dumps(params or {}, sort_keys=True, ensure_ascii=False)
        digest = hashlib.sha256(f"{path}?{canonical}".encode()).hexdigest()[:32]
        self.session.add(
            RawResponse(
                endpoint=path,
                params_hash=digest,
                status_code=status_code,
                fetched_at=_utcnow(),
                payload=payload,
            )
        )
        self.session.commit()
