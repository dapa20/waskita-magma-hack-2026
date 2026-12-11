"""Perkaya data kecamatan dengan zona KRB resmi dari endpoint publik MAGMA.

Endpoint `my-location` tidak memerlukan token dan mengembalikan zona KRB
(volcano.indga: 1-3) untuk sebuah koordinat. Dengan begitu Impact Simulator
memakai zonasi resmi, bukan menafsirkan ulang status gunung api.

Jalankan dari folder backend:

    python -m app.ingest.geo
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import httpx

from ..config import get_settings

MY_LOCATION_URL = "https://vsi.esdm.go.id/data/api/public/geohazard/my-location"


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius = 6371.0088
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * radius * math.asin(math.sqrt(a))


def enrich(path: Path) -> int:
    payload = json.loads(path.read_text(encoding="utf-8"))
    summit = payload["_meta"]["summit"]
    updated = 0

    with httpx.Client(timeout=20.0, headers={"User-Agent": "WASKITA/0.1"}) as client:
        for kecamatan in payload["kecamatan"]:
            lat, lon = kecamatan["lat"], kecamatan["lon"]
            kecamatan["distance_km"] = round(
                haversine_km(summit["lat"], summit["lon"], lat, lon), 2
            )
            try:
                response = client.get(MY_LOCATION_URL, params={"lat": lat, "lng": lon})
                if response.status_code == 200:
                    data = (response.json() or {}).get("data") or {}
                    volcano = data.get("volcano") or {}
                    kecamatan["krb_level"] = volcano.get("indga")
                    kecamatan["krb_remark"] = volcano.get("remark")
                    kecamatan["krb_name"] = volcano.get("namobj")
                    updated += 1
                else:
                    kecamatan["krb_level"] = None
                    kecamatan["krb_remark"] = f"HTTP {response.status_code}"
            except httpx.HTTPError as exc:
                kecamatan["krb_level"] = None
                kecamatan["krb_remark"] = f"gagal: {exc.__class__.__name__}"
            print(
                f"  {kecamatan['name']:<16} {kecamatan['distance_km']:>6.2f} km  "
                f"KRB={kecamatan.get('krb_level')}"
            )

    payload["_meta"]["krb_enriched_at"] = "via MAGMA my-location (publik)"
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return updated


def main() -> int:
    path = get_settings().data_dir / "kecamatan_merapi.json"
    if not path.exists():
        print(f"GAGAL: {path} tidak ditemukan", file=sys.stderr)
        return 1
    count = enrich(path)
    print(f"Selesai: {count} kecamatan diperkaya zona KRB -> {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
