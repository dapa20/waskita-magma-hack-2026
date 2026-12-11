"""Impact Simulator: perkiraan dampak per tingkat zona rawan bencana (KRB).

Zona berasal dari endpoint publik MAGMA `my-location` (point-in-polygon) untuk
pusat tiap kecamatan, sehingga tidak ada penafsiran ulang status gunung api.
Simulasi menjawab: "jika dampak mencapai zona KRB tertentu, kecamatan mana dan
berapa penduduk yang berada di dalamnya".

Batas kejujuran yang dijaga:
  * Uji titik memakai pusat kecamatan, bukan irisan luas wilayah.
  * Angka penduduk masih perkiraan dan ditandai `verified: false` sampai data
    BPS dari tim geografi masuk.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

from ..config import get_settings

KRB_LABELS = {
    1: "KRB I — sering terlanda",
    2: "KRB II — berpotensi terlanda",
    3: "KRB III — kawasan rawan (evakuasi)",
}

# Tingkat simulasi -> KRB minimum yang dihitung "terdampak".
SIMULATION_STEPS = [
    {"key": "waspada", "label": "Waspada", "krb_min": 1},
    {"key": "siaga", "label": "Siaga", "krb_min": 2},
    {"key": "awas", "label": "Awas", "krb_min": 3},
]


@dataclass
class ImpactResult:
    steps: list[dict[str, object]]
    radius_km: float | None
    meta: dict[str, object]


def _load_dataset(path: Path) -> dict[str, object] | None:
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def compute_impact(radius_km: float | None = None) -> ImpactResult:
    settings = get_settings()
    payload = _load_dataset(settings.data_dir / "kecamatan_merapi.json")
    if payload is None:
        return ImpactResult(
            steps=[],
            radius_km=radius_km,
            meta={"available": False, "reason": "data/kecamatan_merapi.json belum ada"},
        )

    meta = payload.get("_meta") or {}
    kecamatan = payload.get("kecamatan") or []
    steps: list[dict[str, object]] = []

    for step in SIMULATION_STEPS:
        affected = [
            item
            for item in kecamatan
            if isinstance(item.get("krb_level"), int) and item["krb_level"] >= step["krb_min"]
        ]
        affected.sort(key=lambda item: (-(item.get("population") or 0), item.get("name") or ""))
        steps.append(
            {
                "key": step["key"],
                "label": step["label"],
                "krb_min": step["krb_min"],
                "krb_label": KRB_LABELS.get(step["krb_min"]),
                "count": len(affected),
                "population": sum(int(item.get("population") or 0) for item in affected),
                "kecamatan": affected,
            }
        )

    return ImpactResult(
        steps=steps,
        radius_km=radius_km,
        meta={
            "available": True,
            "verified": bool(meta.get("verified")),
            "population_source": meta.get("population_source"),
            "summit": meta.get("summit"),
            "krb_source": "MAGMA my-location (point-in-polygon, endpoint publik)",
            "method": (
                "Pusat kecamatan diuji terhadap poligon KRB; kecamatan dianggap terdampak "
                "bila pusatnya berada di zona dengan kelas >= ambang simulasi. "
                "Bukan irisan luas wilayah."
            ),
            "all_kecamatan": kecamatan,
        },
    )
