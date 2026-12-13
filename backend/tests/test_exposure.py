"""Test endpoint paparan (snapshot WebGIS GEE)."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_exposure_returns_snapshot(client):
    response = client.get("/api/exposure?code=MER")
    assert response.status_code == 200
    body = response.json()
    snapshot = body["snapshot"]
    assert snapshot["volcano_code"] == "MER"
    assert snapshot["population"] > 0
    assert snapshot["krb_area_km2"] > 0
    assert snapshot["as_of"]
    assert snapshot["source_url"].startswith("https://")


def test_exposure_unknown_code_404(client):
    assert client.get("/api/exposure?code=ZZZ").status_code == 404


def test_security_headers_allow_earthengine_frame(client):
    response = client.get("/api/health")
    csp = response.headers["Content-Security-Policy"]
    assert "frame-src https://*.earthengine.app" in csp
