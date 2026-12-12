"""Test perilaku klien MAGMA: cooldown login, throttle, parsing waktu."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.config import Settings
from app.db import Base
from app.magma.client import MagmaClient, _parse_utc
from app.models import ApiToken


def _client(**overrides) -> MagmaClient:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    session = Session(engine)
    settings = Settings(
        **{
            "magma_app_id": "x",
            "magma_secret_key": "y",
            "login_cooldown_minutes": 60,
            "request_interval_seconds": 1.1,
            **overrides,
        }
    )
    return MagmaClient(session, settings)


def _token(fetched_minutes_ago: int) -> ApiToken:
    return ApiToken(
        token="t",
        token_type="Bearer",
        expired_at=None,
        fetched_at=datetime.now(timezone.utc) - timedelta(minutes=fetched_minutes_ago),
    )


def test_parse_utc_handles_z_suffix():
    parsed = _parse_utc("2026-12-14T07:00:00Z")
    assert parsed is not None
    assert parsed.tzinfo is not None
    assert parsed.hour == 7


def test_parse_utc_handles_invalid():
    assert _parse_utc("bukan tanggal") is None
    assert _parse_utc(None) is None


def test_cooldown_active_within_hour():
    client = _client()
    assert client._cooldown_active(_token(10)) is True


def test_cooldown_inactive_after_hour():
    client = _client()
    assert client._cooldown_active(_token(61)) is False


def test_cooldown_inactive_without_token():
    client = _client()
    assert client._cooldown_active(None) is False


def test_throttle_respects_interval():
    client = _client(request_interval_seconds=0.05)
    import time

    start = time.monotonic()
    client._throttle()
    client._throttle()
    elapsed = time.monotonic() - start
    assert elapsed >= 0.04


def test_offline_mode_blocks_login():
    client = _client(offline_mode=True)
    import pytest

    from app.magma.client import MagmaError

    with pytest.raises(MagmaError):
        client.login()
