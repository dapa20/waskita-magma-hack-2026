"""Stream-parse and optimize GeoJSON layers in data/ into frontend/public/geo/.

Clips all layers to the 25 km Merapi ROI (lon 110.22..110.67, lat -7.77..-7.31),
simplifies vertices, rounds coordinates to 4 decimal places, and caps dense
vector layers so the browser renders every layer smoothly.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Iterator

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "data"
OUT_DIR = ROOT / "frontend" / "public" / "geo"

LON_MIN, LON_MAX = 110.22, 110.67
LAT_MIN, LAT_MAX = -7.77, -7.31

MAJOR_ROADS = {
    "motorway",
    "trunk",
    "primary",
    "secondary",
    "tertiary",
    "motorway_link",
    "trunk_link",
    "primary_link",
    "secondary_link",
}

MAIN_RIVERS = {"river", "canal", "stream"}


def iter_features(path: Path, chunk_size: int = 4 * 1024 * 1024) -> Iterator[dict[str, Any]]:
    """Stream-parse features from a minified GeoJSON FeatureCollection."""
    decoder = json.JSONDecoder()
    with path.open("r", encoding="utf-8") as f:
        buf = f.read(chunk_size)
        idx = buf.find('"features"')
        if idx == -1:
            return
        bracket = buf.find("[", idx)
        if bracket == -1:
            return
        buf = buf[bracket + 1 :]
        pos = 0
        eof = False

        while True:
            while True:
                while pos < len(buf) and buf[pos] in " \t\r\n,":
                    pos += 1
                if pos < len(buf):
                    break
                if eof:
                    return
                more = f.read(chunk_size)
                if not more:
                    eof = True
                    return
                buf = more
                pos = 0

            if buf[pos] == "]":
                return

            while True:
                try:
                    obj, next_pos = decoder.raw_decode(buf, pos)
                    pos = next_pos
                    yield obj
                    break
                except json.JSONDecodeError:
                    if eof:
                        return
                    more = f.read(chunk_size)
                    if not more:
                        eof = True
                        return
                    buf = buf[pos:] + more
                    pos = 0


def first_coord(coords: Any) -> tuple[float, float] | None:
    if not isinstance(coords, list) or not coords:
        return None
    if isinstance(coords[0], (int, float)):
        return float(coords[0]), float(coords[1])
    return first_coord(coords[0])


def any_in_roi(coords: Any) -> bool:
    if not isinstance(coords, list) or not coords:
        return False
    if isinstance(coords[0], (int, float)):
        lon, lat = coords[0], coords[1]
        return LON_MIN <= lon <= LON_MAX and LAT_MIN <= lat <= LAT_MAX
    # Sample points for speed on huge polygons/lines
    step = max(1, len(coords) // 16)
    for i in range(0, len(coords), step):
        if any_in_roi(coords[i]):
            return True
    return any_in_roi(coords[-1])


def simplify_ring(pts: list[list[float]], max_pts: int = 80) -> list[list[float]]:
    if len(pts) <= 4:
        return [[round(p[0], 4), round(p[1], 4)] for p in pts]
    step = max(1, len(pts) // max_pts)
    out = [[round(pts[i][0], 4), round(pts[i][1], 4)] for i in range(0, len(pts), step)]
    last = [round(pts[-1][0], 4), round(pts[-1][1], 4)]
    if out[-1] != last:
        out.append(last)
    return out


def simplify_geom(geom: dict[str, Any], max_pts: int = 80) -> dict[str, Any]:
    gtype = geom.get("type")
    coords = geom.get("coordinates")
    if gtype == "Point":
        return {"type": "Point", "coordinates": [round(coords[0], 4), round(coords[1], 4)]}
    if gtype == "MultiPoint":
        return {"type": "MultiPoint", "coordinates": simplify_ring(coords, max_pts)}
    if gtype == "LineString":
        return {"type": "LineString", "coordinates": simplify_ring(coords, max_pts)}
    if gtype == "MultiLineString":
        return {"type": "MultiLineString", "coordinates": [simplify_ring(r, max_pts) for r in coords]}
    if gtype == "Polygon":
        return {"type": "Polygon", "coordinates": [simplify_ring(r, max_pts) for r in coords[:2]]}
    if gtype == "MultiPolygon":
        return {
            "type": "MultiPolygon",
            "coordinates": [[simplify_ring(r, max_pts) for r in poly[:2]] for poly in coords[:8]],
        }
    return geom


def keep_props(props: dict[str, Any] | None, keys: tuple[str, ...]) -> dict[str, Any]:
    if not props:
        return {}
    return {k: props[k] for k in keys if props.get(k) not in (None, "")}


def process_layer(
    src_name: str,
    out_name: str,
    prop_keys: tuple[str, ...],
    max_features: int = 3000,
    max_pts: int = 80,
    fclass_allow: set[str] | None = None,
    skip_roi: bool = False,
) -> None:
    src = DATA_DIR / src_name
    if not src.exists():
        print(f"SKIP {src_name} (not found)")
        return

    features: list[dict[str, Any]] = []
    seen = 0
    for feat in iter_features(src):
        seen += 1
        geom = feat.get("geometry")
        if not geom:
            continue
        props = feat.get("properties") or {}
        if fclass_allow is not None and props.get("fclass") not in fclass_allow:
            continue
        if not skip_roi and not any_in_roi(geom.get("coordinates")):
            continue
        features.append(
            {
                "type": "Feature",
                "properties": keep_props(props, prop_keys),
                "geometry": simplify_geom(geom, max_pts=max_pts),
            }
        )
        if len(features) >= max_features:
            break

    out_path = OUT_DIR / out_name
    out_obj = {"type": "FeatureCollection", "features": features}
    out_path.write_text(json.dumps(out_obj, separators=(",", ":")), encoding="utf-8")
    kb = out_path.stat().st_size / 1024
    print(f"{out_name:18s} | {len(features):5d} features (scanned {seen:7d}) | {kb:7.1f} KB")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    process_layer("KRB_III_Merapi.geojson", "krb3.json", ("namobj", "remark"), max_pts=300, skip_roi=True)
    process_layer("KRB_II_Merapi.geojson", "krb2.json", ("namobj", "remark"), max_pts=300, skip_roi=True)
    process_layer("KRB_I_Merapi.geojson", "krb1.json", ("namobj", "remark"), max_pts=300, skip_roi=True)

    process_layer("Merapi_Kabupaten.geojson", "kabupaten.json", ("WADMKK", "WADMPR"), max_features=20, max_pts=120)
    process_layer("Merapi_Kecamatan.geojson", "kecamatan.json", ("WADMKC", "WADMKK"), max_features=100, max_pts=80)
    process_layer("Merapi_Desa.geojson", "desa.json", ("WADMKD", "WADMKC", "NAMOBJ"), max_features=450, max_pts=40)

    process_layer("Merapi_Sungai.geojson", "sungai.json", ("name", "fclass"), max_features=800, max_pts=35, fclass_allow=MAIN_RIVERS)
    process_layer("Merapi_Jalan.geojson", "jalan.json", ("name", "fclass"), max_features=2200, max_pts=25, fclass_allow=MAJOR_ROADS)

    process_layer("Merapi_POI.geojson", "poi.json", ("name", "fclass"), max_features=1200)
    process_layer("Merapi_POI_Area.geojson", "poi_area.json", ("name", "fclass"), max_features=800, max_pts=20)
    process_layer("Merapi_Bangunan.geojson", "bangunan.json", ("name", "fclass", "type"), max_features=1500)
    process_layer("Merapi_Permukiman.geojson", "permukiman.json", ("name", "fclass"), max_features=1500, max_pts=14)


if __name__ == "__main__":
    main()
