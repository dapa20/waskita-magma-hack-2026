"""Test filter & validasi endpoint /api/reports."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_reports_default_ok(client):
    response = client.get("/api/reports?code=MER&limit=5")
    assert response.status_code == 200
    assert len(response.json()["items"]) <= 5


def test_reports_date_range_filter(client):
    response = client.get("/api/reports?code=MER&start=2024-01-01&end=2024-01-31&limit=50")
    assert response.status_code == 200
    for item in response.json()["items"]:
        assert "2024-01-01" <= item["report_date"] <= "2024-01-31"


def test_reports_invalid_range_rejected(client):
    response = client.get("/api/reports?code=MER&start=2025-01-01&end=2024-01-01")
    assert response.status_code == 400


def test_reports_query_too_long_rejected(client):
    response = client.get("/api/reports?code=MER&q=" + "a" * 200)
    assert response.status_code == 422


def test_reports_query_filter_narrows(client):
    base = client.get("/api/reports?code=MER&limit=200").json()["items"]
    if not base:
        pytest.skip("tidak ada data laporan")
    notice = base[0]["noticenumber"]
    response = client.get(f"/api/reports?code=MER&q={notice}")
    assert response.status_code == 200
    items = response.json()["items"]
    assert any(item["noticenumber"] == notice for item in items)


def test_reports_quake_type_filter(client):
    series = client.get("/api/series?code=MER&days=400").json()
    types = series.get("types") or []
    if not types:
        pytest.skip("tidak ada jenis gempa")
    qtype = types[0]
    response = client.get("/api/reports", params={"code": "MER", "quake_type": qtype, "limit": 20})
    assert response.status_code == 200
    for item in response.json()["items"]:
        names = [row["quake_type"] for row in item["gempa"]]
        assert qtype in names


def test_reports_quake_type_too_long_rejected(client):
    response = client.get("/api/reports?code=MER&quake_type=" + "x" * 60)
    assert response.status_code == 422
