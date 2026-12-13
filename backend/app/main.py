"""API WASKITA (FastAPI).

Atribusi wajib ada di setiap keluaran data kebencanaan:
  * sumber "MAGMA Indonesia, PVMBG"
  * waktu pembaruan data
  * keterangan bahwa aplikasi bukan kanal peringatan resmi PVMBG
"""

from __future__ import annotations

import json
from contextlib import asynccontextmanager
from dataclasses import asdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, Response
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .analysis.analog import find_analogs
from .analysis.impact import compute_impact
from .analysis.series import build_daily_series
from .analysis.sitrep import build_sitrep
from .analysis.timemachine import list_events, replay
from .config import get_settings
from .db import create_all, get_session
from .models import ActivityLevel, SeismicSeries, VolcanoReport
from .security import (
    ApiGuardMiddleware,
    RateLimitMiddleware,
    SecurityHeadersMiddleware,
    resolve_volcano_code,
)
from .parse.seismic import parse_gempa, parse_radius_km

LEVEL_LABELS = {
    1: "Level I (Normal)",
    2: "Level II (Waspada)",
    3: "Level III (Siaga)",
    4: "Level IV (Awas)",
}

ATTRIBUTION = {
    "source": "MAGMA Indonesia, PVMBG",
    "disclaimer": "Aplikasi ini bukan kanal peringatan resmi PVMBG. "
    "Selalu ikuti informasi resmi Badan Geologi.",
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        create_all()
    except Exception as exc:
        import logging
        logging.getLogger("waskita").warning("create_all() dilewati saat startup: %s", exc)
    yield


app = FastAPI(
    title="WASKITA API",
    version="0.3.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_methods=["GET"],
    allow_headers=["*"],
)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(ApiGuardMiddleware)

STATIC_DIR = Path(__file__).parent / "static"
DIST_DIR = Path(__file__).resolve().parents[2] / "frontend" / "dist"

if STATIC_DIR.is_dir():
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
if (DIST_DIR / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=DIST_DIR / "assets"), name="assets")


def _spa_index() -> Response:
    """Sajikan UI React bila sudah dibangun; jika belum, halaman petunjuk build."""
    built = DIST_DIR / "index.html"
    if built.is_file():
        return FileResponse(built)
    fallback = STATIC_DIR / "index.html"
    if fallback.is_file():
        return FileResponse(fallback)
    return HTMLResponse(
        "<h1>WASKITA</h1><p>UI belum dibangun. Jalankan "
        "<code>cd frontend &amp;&amp; npm run build</code>.</p>",
        status_code=503,
    )


@app.get("/", include_in_schema=False)
def index() -> Response:
    return _spa_index()


# --------------------------------------------------------------------- helpers
def _attribution(updated_at: datetime | None) -> dict[str, str | None]:
    return {
        **ATTRIBUTION,
        "data_updated_at": updated_at.isoformat() if updated_at else None,
    }


def _resolve_code(session: Session, code: str | None) -> str:
    return resolve_volcano_code(session, code, get_settings().volcano_code)


def _latest_report(session: Session, code: str) -> VolcanoReport | None:
    return session.scalars(
        select(VolcanoReport)
        .where(VolcanoReport.code == code)
        .order_by(VolcanoReport.report_ts.desc())
    ).first()


def _level_row(session: Session, code: str) -> ActivityLevel | None:
    return session.scalars(
        select(ActivityLevel)
        .where(ActivityLevel.code == code)
        .order_by(ActivityLevel.since_date.desc())
    ).first()


def _seismic_payload(series, index: int) -> dict[str, object]:
    if index < 0 or index >= len(series):
        return {"report_date": None, "noticenumber": None, "complete": False, "by_type": [], "total": 0}
    types = series.types
    row = series.matrix[index]
    pairs = [(types[i], int(row[i])) for i in range(len(types)) if row[i] > 0]
    pairs.sort(key=lambda item: item[1], reverse=True)
    notice = series.notices[index]
    return {
        "report_date": series.dates[index].isoformat(),
        "noticenumber": notice,
        "complete": notice.endswith("2400"),
        "by_type": [{"quake_type": name, "count": count} for name, count in pairs],
        "total": sum(count for _, count in pairs),
    }


# ---------------------------------------------------------------------- routes
@app.get("/api/health")
def health() -> dict[str, object]:
    settings = get_settings()
    return {
        "status": "ok",
        "offline_mode": settings.offline_mode,
        "volcano_code": settings.volcano_code,
    }


@app.get("/api/volcanoes")
def volcanoes(session: Session = Depends(get_session)) -> dict[str, object]:
    """Daftar gunung api yang sudah punya data di basis data."""
    rows = session.execute(
        select(
            VolcanoReport.code,
            func.max(VolcanoReport.volcano_name),
            func.count(),
            func.min(VolcanoReport.report_date),
            func.max(VolcanoReport.report_date),
        ).group_by(VolcanoReport.code)
    ).all()
    return {
        "items": [
            {
                "code": code,
                "name": name,
                "reports": int(count),
                "first_date": first.isoformat() if first else None,
                "last_date": last.isoformat() if last else None,
            }
            for code, name, count, first, last in sorted(rows, key=lambda row: -row[2])
        ]
    }


@app.get("/api/summary")
def summary(
    code: str | None = Query(default=None, max_length=8),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    volcano_code = _resolve_code(session, code)
    latest = _latest_report(session, volcano_code)
    level_row = _level_row(session, volcano_code)
    level = level_row.level if level_row else (latest.level if latest else None)

    series = build_daily_series(session, volcano_code)
    payload = _seismic_payload(series, len(series) - 1)

    return {
        "volcano": {
            "code": volcano_code,
            "name": latest.volcano_name if latest else None,
            "level": level,
            "level_label": LEVEL_LABELS.get(level) if level else None,
            "since_date": level_row.since_date.isoformat() if level_row else None,
        },
        "latest_report": {
            "noticenumber": latest.noticenumber if latest else None,
            "report_date": latest.report_date.isoformat() if latest else None,
            "report_ts": latest.report_ts.isoformat() if latest else None,
            "visual": latest.visual if latest else None,
            "rekomendasi": latest.rekomendasi if latest else None,
        },
        "seismic_last_24h": payload,
        "attribution": _attribution(latest.report_ts if latest else None),
    }


@app.get("/api/series")
def series(
    code: str | None = Query(default=None, max_length=8),
    days: int = Query(default=14, ge=1, le=400),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    volcano_code = _resolve_code(session, code)
    full = build_daily_series(session, volcano_code)
    cutoff = date.today() - timedelta(days=days - 1)
    start_index = 0
    for index, day in enumerate(full.dates):
        if day >= cutoff:
            start_index = index
            break
    else:
        start_index = max(0, len(full) - days)

    window = full.slice_rows(start_index, len(full))
    latest = full.dates[-1] if full.dates else None

    return {
        "volcano_code": volcano_code,
        "days": days,
        "types": full.types,
        "series": [
            {
                "date": day.isoformat(),
                "noticenumber": notice,
                "complete": notice.endswith("2400"),
                "level": window.levels[index],
                "total": sum(window.matrix[index]),
                "by_type": {
                    window.types[i]: window.matrix[index][i]
                    for i in range(len(window.types))
                    if window.matrix[index][i] > 0
                },
            }
            for index, (day, notice) in enumerate(zip(window.dates, window.notices))
        ],
        "attribution": _attribution(
            datetime.combine(latest, datetime.min.time(), tzinfo=timezone.utc) if latest else None
        ),
    }


@app.get("/api/analog")
def analog(
    code: str | None = Query(default=None, max_length=8),
    window: int = Query(default=14, ge=5, le=96),
    horizon: int = Query(default=14, ge=1, le=60),
    top_k: int = Query(default=3, ge=1, le=6),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    volcano_code = _resolve_code(session, code)
    result = find_analogs(session, volcano_code, window=window, horizon=horizon, top_k=top_k)
    latest = _latest_report(session, volcano_code)

    series = build_daily_series(session, volcano_code)

    def type_totals(start, stop) -> dict[str, int]:
        if start not in series.dates or stop not in series.dates:
            return {}
        begin = series.dates.index(start)
        finish = series.dates.index(stop)
        totals: dict[str, int] = {}
        for row in series.matrix[begin : finish + 1]:
            for index, value in enumerate(row):
                if value:
                    totals[series.types[index]] = totals.get(series.types[index], 0) + int(value)
        return dict(sorted(totals.items(), key=lambda item: -item[1]))

    current_by_type = (
        type_totals(result.current_start, result.current_end)
        if result.current_start and result.current_end
        else {}
    )

    return {
        "volcano_code": volcano_code,
        "window": result.window,
        "horizon": result.horizon,
        "current": {
            "start": result.current_start.isoformat() if result.current_start else None,
            "end": result.current_end.isoformat() if result.current_end else None,
            "by_type": current_by_type,
        },
        "sample_size": result.sample_size,
        "confidence": result.confidence,
        "note": result.note,
        "matches": [
            {
                "start_date": match.start_date.isoformat(),
                "end_date": match.end_date.isoformat(),
                "similarity": match.similarity,
                "distance": match.distance,
                "peak_total": match.peak_total,
                "peak_date": match.peak_date.isoformat() if match.peak_date else None,
                "peak_days_after": match.peak_days_after,
                "level_start": match.level_start,
                "level_end": match.level_end,
                "level_changes": match.level_changes,
                "noticenumber": match.notice,
                "by_type": type_totals(match.start_date, match.end_date),
            }
            for match in result.matches
        ],
        "attribution": _attribution(latest.report_ts if latest else None),
    }


@app.get("/api/analog/overlay")
def analog_overlay(
    code: str | None = Query(default=None, max_length=8),
    window: int = Query(default=14, ge=5, le=96),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    """Deret ternormalisasi untuk grafik tumpang tindih (kondisi kini vs analog)."""
    volcano_code = _resolve_code(session, code)
    result = find_analogs(session, volcano_code, window=window, top_k=3)
    full = build_daily_series(session, volcano_code)

    import numpy as np

    matrix = np.array(full.matrix, dtype=float)
    mean = matrix.mean(axis=0) if len(matrix) else np.zeros(len(full.types))
    std = matrix.std(axis=0) if len(matrix) else np.ones(len(full.types))
    std[std < 1e-6] = 1.0
    totals = ((matrix - mean) / std).sum(axis=1) if len(matrix) else np.array([])

    def window_totals(end_date: date) -> list[float]:
        if end_date not in full.dates:
            return []
        end_index = full.dates.index(end_date)
        start_index = max(0, end_index - result.window + 1)
        return [round(float(value), 2) for value in totals[start_index : end_index + 1]]

    overlays = [
        {
            "label": f"{match.start_date.isoformat()} – {match.end_date.isoformat()}",
            "similarity": match.similarity,
            "values": window_totals(match.end_date),
        }
        for match in result.matches
    ]
    current = []
    if result.current_end is not None and result.current_end in full.dates:
        end_index = full.dates.index(result.current_end)
        start_index = max(0, end_index - result.window + 1)
        current = [round(float(value), 2) for value in totals[start_index : end_index + 1]]

    return {
        "window": result.window,
        "current_label": (
            f"{result.current_start.isoformat()} – {result.current_end.isoformat()}"
            if result.current_start and result.current_end
            else None
        ),
        "current": current,
        "overlays": overlays,
        "note": "Nilai ternormalisasi (z-score) total gempa harian; sumbu Y bukan jumlah kejadian mentah.",
    }


@app.get("/api/impact")
def impact(
    code: str | None = Query(default=None, max_length=8),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    volcano_code = _resolve_code(session, code)
    latest = _latest_report(session, volcano_code)
    radius = parse_radius_km(latest.rekomendasi) if latest else None
    result = compute_impact(radius_km=radius)

    return {
        "volcano_code": volcano_code,
        "radius_km": result.radius_km,
        "steps": result.steps,
        "meta": result.meta,
        "attribution": _attribution(latest.report_ts if latest else None),
    }


@app.get("/api/exposure")
def exposure(
    code: str | None = Query(default=None, max_length=8),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    """Angka paparan (snapshot WebGIS GEE) untuk zona KRB.

    Nilai berasal dari `data/gee_snapshot.json` yang dihasilkan WebGIS Earth
    Engine, disertai tanggal dan URL sumber agar dapat ditelusuri.
    """
    volcano_code = _resolve_code(session, code)
    snapshot_path = get_settings().data_dir / "gee_snapshot.json"
    if not snapshot_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Snapshot paparan belum tersedia.",
        )
    payload = json.loads(snapshot_path.read_text(encoding="utf-8"))
    latest = _latest_report(session, volcano_code)
    return {
        "volcano_code": volcano_code,
        "snapshot": payload,
        "attribution": _attribution(latest.report_ts if latest else None),
    }


@app.get("/api/reports")
def reports(
    code: str | None = Query(default=None, max_length=8),
    limit: int = Query(default=20, ge=1, le=200),
    q: str | None = Query(default=None, max_length=100),
    start: date | None = Query(default=None),
    end: date | None = Query(default=None),
    quake_type: str | None = Query(default=None, max_length=48),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    volcano_code = _resolve_code(session, code)
    if start is not None and end is not None and start > end:
        raise HTTPException(
            status_code=400,
            detail="Tanggal awal tidak boleh setelah tanggal akhir.",
        )

    stmt = select(VolcanoReport).where(VolcanoReport.code == volcano_code)
    if start is not None:
        stmt = stmt.where(VolcanoReport.report_date >= start)
    if end is not None:
        stmt = stmt.where(VolcanoReport.report_date <= end)
    if quake_type and quake_type.strip():
        notices = select(SeismicSeries.noticenumber).where(
            SeismicSeries.code == volcano_code,
            SeismicSeries.quake_type == quake_type.strip(),
        )
        stmt = stmt.where(VolcanoReport.noticenumber.in_(notices))
    if q and q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                VolcanoReport.noticenumber.ilike(like),
                VolcanoReport.visual.ilike(like),
                VolcanoReport.rekomendasi.ilike(like),
            )
        )
    rows = session.scalars(
        stmt.order_by(VolcanoReport.report_ts.desc()).limit(limit)
    ).all()

    return {
        "volcano_code": volcano_code,
        "items": [
            {
                "noticenumber": report.noticenumber,
                "report_date": report.report_date.isoformat(),
                "report_ts": report.report_ts.isoformat(),
                "level": report.level,
                "level_label": LEVEL_LABELS.get(report.level or 0),
                "visual": report.visual,
                "gempa": [
                    {
                        "quake_type": record.quake_type,
                        "count": record.count,
                        "amp_min": record.amp_min,
                        "amp_max": record.amp_max,
                    }
                    for record in parse_gempa(report.gempa_raw)
                ],
                "rekomendasi": report.rekomendasi,
            }
            for report in rows
        ],
        "attribution": _attribution(rows[0].report_ts if rows else None),
    }


@app.get("/api/sitrep")
def sitrep(
    code: str | None = Query(default=None, max_length=8),
    impact_step: str = Query(default="siaga", pattern="^(waspada|siaga|awas)$"),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    volcano_code = _resolve_code(session, code)
    latest = _latest_report(session, volcano_code)
    level_row = _level_row(session, volcano_code)
    level = level_row.level if level_row else (latest.level if latest else None)

    series = build_daily_series(session, volcano_code)
    seismic = _seismic_payload(series, len(series) - 1)

    analog_result = find_analogs(session, volcano_code)
    top = analog_result.matches[0] if analog_result.matches else None
    analog_payload = (
        {
            "window": analog_result.window,
            "matches": True,
            "match_start": top.start_date.isoformat(),
            "match_end": top.end_date.isoformat(),
            "similarity": top.similarity,
            "level_start": top.level_start,
            "level_end": top.level_end,
        }
        if top
        else {"window": analog_result.window, "matches": []}
    )

    impact_result = compute_impact(radius_km=parse_radius_km(latest.rekomendasi) if latest else None)
    step = next((s for s in impact_result.steps if s["key"] == impact_step), None)

    facts: list[dict[str, object]] = [
        {
            "n": 1,
            "label": "Tingkat aktivitas",
            "value": LEVEL_LABELS.get(level or 0, "Tidak diketahui"),
            "source": "MAGMA · Tingkat Aktivitas Gunung Api",
            "matched": True,
        },
        {
            "n": 2,
            "label": "Gempa 24 jam",
            "value": f"{seismic['total']} kejadian",
            "source": f"MAGMA · VAR {seismic['noticenumber']}",
            "matched": True,
        },
        {
            "n": 3,
            "label": "Skor analog tertinggi",
            "value": f"{top.similarity}%" if top else "tidak tersedia",
            "source": "WASKITA · Analog Engine (DTW)",
            "matched": True,
        },
        {
            "n": 4,
            "label": f"Perkiraan dampak ({impact_step})",
            "value": (
                f"{step['count']} kecamatan · {step['population']} jiwa"
                if step
                else "tidak tersedia"
            ),
            "source": "WASKITA · Impact Simulator (KRB MAGMA + BPS)",
            "matched": bool(step),
        },
    ]

    result = build_sitrep(
        volcano_code=volcano_code,
        volcano_name=latest.volcano_name if latest else volcano_code,
        level=level,
        since_date=level_row.since_date if level_row else None,
        report_date=latest.report_date if latest else None,
        notice_time=(
            f"{seismic['noticenumber'][8:10]}:{seismic['noticenumber'][10:12]}"
            if seismic["noticenumber"]
            else "—"
        ),
        seismic_rows=seismic["by_type"],
        seismic_total=int(seismic["total"]),
        seismic_complete=bool(seismic["complete"]),
        rekomendasi=latest.rekomendasi if latest else None,
        analog=analog_payload,
        impact_step=step,
        facts=facts,
    )

    return {
        "volcano_code": volcano_code,
        "text": result.text,
        "facts": result.facts,
        "generated_at": result.generated_at,
        "attribution": _attribution(latest.report_ts if latest else None),
    }

@app.get("/api/timemachine/events")
def timemachine_events(
    code: str | None = Query(default=None, max_length=8),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    """Daftar kejadian masa lalu yang bisa diputar ulang (klaster puncak gempa)."""
    volcano_code = _resolve_code(session, code)
    events = list_events(session, volcano_code)
    latest = _latest_report(session, volcano_code)
    return {
        "volcano_code": volcano_code,
        "events": [event.as_dict() for event in events],
        "attribution": _attribution(latest.report_ts if latest else None),
    }


@app.get("/api/timemachine/replay")
def timemachine_replay(
    code: str | None = Query(default=None, max_length=8),
    start: date = Query(..., description="Tanggal awal kejadian (YYYY-MM-DD)"),
    end: date = Query(..., description="Tanggal akhir kejadian (YYYY-MM-DD)"),
    window: int = Query(default=14, ge=3, le=96),
    threshold: float = Query(default=70.0, ge=0, le=100),
    session: Session = Depends(get_session),
) -> dict[str, object]:
    """Putar ulang satu kejadian tanpa kebocoran data masa depan."""
    volcano_code = _resolve_code(session, code)
    result = replay(session, volcano_code, start, end, window=window, threshold=threshold)
    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Kejadian tidak ditemukan pada rentang tanggal tersebut.",
        )
    latest = _latest_report(session, volcano_code)
    return {
        "volcano_code": volcano_code,
        "event": {"start_date": start.isoformat(), "end_date": end.isoformat()},
        **result,
        "attribution": _attribution(latest.report_ts if latest else None),
    }


# SPA fallback: rute non-API (mis. /analog) tetap memuat UI React.
@app.get("/{full_path:path}", include_in_schema=False)
def spa_fallback(full_path: str) -> Response:
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not Found")
    if full_path:
        candidate = (DIST_DIR / full_path).resolve()
        try:
            candidate.relative_to(DIST_DIR.resolve())
        except ValueError:
            raise HTTPException(status_code=404, detail="Not Found")
        if candidate.is_file():
            return FileResponse(candidate)
    return _spa_index()
