"""Unit test lapisan keamanan: header, validasi kode, guard metode."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_security_headers_present(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Referrer-Policy"] == "strict-origin-when-cross-origin"
    assert "frame-ancestors 'none'" in response.headers["Content-Security-Policy"]


def test_unknown_volcano_code_returns_404(client):
    response = client.get("/api/summary?code=ZZZ")
    assert response.status_code == 404
    assert "tidak tersedia" in response.json()["detail"]


def test_invalid_volcano_code_returns_4xx(client):
    # Ditolak oleh validasi panjang (422) atau validasi kode (400).
    response = client.get("/api/summary?code=../../etc")
    assert response.status_code in (400, 422)


def test_non_alnum_code_rejected(client):
    response = client.get("/api/summary?code=ME%3B%20DROP")
    assert response.status_code in (400, 404, 422)


def test_non_get_method_rejected_on_api(client):
    response = client.post("/api/summary")
    assert response.status_code == 405
    assert response.headers["Allow"] == "GET, HEAD, OPTIONS"


def test_api_unknown_path_returns_404_not_spa(client):
    response = client.get("/api/does-not-exist")
    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/json")


def test_series_days_bounds(client):
    assert client.get("/api/series?days=0").status_code == 422
    assert client.get("/api/series?days=9999").status_code == 422


def test_impact_step_pattern(client):
    assert client.get("/api/sitrep?impact_step=ngawur").status_code == 422
