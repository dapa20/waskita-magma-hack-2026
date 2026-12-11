"""Muat data seed ke basis data dan parse teks gempa menjadi seri waktu.

Jalankan dari folder backend (setelah `python -m app.ingest.seed`):

    python -m app.ingest.load --code MER
"""

from __future__ import annotations

import argparse
import gzip
import json
import sys
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import SessionLocal, create_all
from ..models import ActivityLevel, SeismicSeries, VolcanoReport
from ..parse.seismic import parse_gempa

DEFAULT_TZ = "Asia/Jakarta"
EMPTY = datetime(1970, 1, 1, tzinfo=timezone.utc)


def _read_json(path: Path) -> dict | None:
    """Baca JSON; dukung versi terkompresi (.json.gz) agar repo tetap ringan."""
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    compressed = path.with_suffix(path.suffix + ".gz")
    if compressed.exists():
        with gzip.open(compressed, "rt", encoding="utf-8") as handle:
            return json.load(handle)
    return None


def _timezone_for(seed_dir: Path, code: str) -> ZoneInfo:
    payload = _read_json(seed_dir / "volcano_list.json") or {}
    if isinstance(payload, list):
        for volcano in payload:
            if str(volcano.get("ga_code", "")).upper() == code:
                name = (volcano.get("since") or {}).get("timezone") or DEFAULT_TZ
                try:
                    return ZoneInfo(name)
                except Exception:
                    break
    return ZoneInfo(DEFAULT_TZ)


def parse_noticenumber(noticenumber: str | None, tz: ZoneInfo) -> tuple[date, datetime]:
    """noticenumber = YYYYMMDDHHMM (HH bisa 24 untuk laporan 24 jam)."""
    raw = (noticenumber or "").strip()
    if len(raw) >= 12 and raw[:12].isdigit():
        year, month, day = int(raw[0:4]), int(raw[4:6]), int(raw[6:8])
        hour, minute = int(raw[8:10]), int(raw[10:12])
        base = date(year, month, day)
        if hour >= 24:
            local = datetime.combine(base + timedelta(days=1), time(0, 0), tzinfo=tz)
        else:
            local = datetime(year, month, day, hour, minute, tzinfo=tz)
        return base, local.astimezone(timezone.utc)
    return EMPTY.date(), EMPTY


def load(code: str, session: Session, seed_dir: Path) -> dict[str, int]:
    tz = _timezone_for(seed_dir, code)
    stats = {"reports": 0, "seismic": 0, "levels": 0, "skipped": 0}

    var_payload = _read_json(seed_dir / f"var_{code}.json")
    if var_payload is None:
        raise FileNotFoundError(
            f"{seed_dir / f'var_{code}.json'} tidak ada. Jalankan app.ingest.seed lebih dulu."
        )

    existing_reports = {
        report.noticenumber: report
        for report in session.scalars(
            select(VolcanoReport).where(VolcanoReport.code == code)
        )
    }
    existing_series = {
        (row.noticenumber, row.quake_type): row
        for row in session.scalars(
            select(SeismicSeries).where(SeismicSeries.code == code)
        )
    }

    for item in var_payload.get("reports", []):
        volcano = item.get("gunung_api") or {}
        last = item.get("laporan_terakhir") or {}
        noticenumber = last.get("noticenumber")
        if not noticenumber:
            stats["skipped"] += 1
            continue

        report_date, report_ts = parse_noticenumber(noticenumber, tz)
        if report_date == EMPTY.date():
            tanggal = last.get("tanggal")
            if not tanggal:
                stats["skipped"] += 1
                continue
            report_date = date.fromisoformat(tanggal)
            report_ts = datetime.combine(report_date, time(0, 0), tzinfo=tz).astimezone(timezone.utc)

        gempa = last.get("gempa") or {}
        gempa_desc = gempa.get("deskripsi")
        visual = (last.get("visual") or {}).get("deskripsi")
        klimatologi = (last.get("klimatologi") or {}).get("deskripsi")

        report = existing_reports.get(noticenumber)
        if report is None:
            report = VolcanoReport(code=code, noticenumber=noticenumber)
            session.add(report)
            existing_reports[noticenumber] = report
            stats["reports"] += 1
        report.volcano_name = volcano.get("nama")
        report.report_date = report_date
        report.report_ts = report_ts
        report.level = volcano.get("status")
        report.visual = visual
        report.klimatologi = klimatologi
        report.gempa_raw = gempa_desc
        report.rekomendasi = last.get("rekomendasi")

        for record in parse_gempa(gempa_desc):
            key = (noticenumber, record.quake_type)
            row = existing_series.get(key)
            if row is None:
                row = SeismicSeries(
                    code=code,
                    noticenumber=noticenumber,
                    report_date=report_date,
                    quake_type=record.quake_type,
                )
                session.add(row)
                existing_series[key] = row
                stats["seismic"] += 1
            row.report_date = report_date
            row.count = record.count
            row.amp_min = record.amp_min
            row.amp_max = record.amp_max
            row.dur_min = record.dur_min
            row.dur_max = record.dur_max

    session.flush()

    status_payload = _read_json(seed_dir / "status_date.json") or {}
    existing_levels = {
        (row.level, row.since_date)
        for row in session.scalars(
            select(ActivityLevel).where(ActivityLevel.code == code)
        )
    }
    for level_block in status_payload.get("latest", []) or []:
        level = level_block.get("level")
        for entry in level_block.get("daftar_gunungapi", []) or []:
            name = str(entry.get("name", ""))
            if not _name_matches(code, name, seed_dir):
                continue
            since_raw = entry.get("date")
            if not since_raw or level is None:
                continue
            since_date = date.fromisoformat(since_raw)
            if (level, since_date) in existing_levels:
                continue
            session.add(ActivityLevel(code=code, level=int(level), since_date=since_date))
            existing_levels.add((level, since_date))
            stats["levels"] += 1

    session.commit()
    return stats


def _name_matches(code: str, name: str, seed_dir: Path) -> bool:
    payload = _read_json(seed_dir / "volcano_list.json") or {}
    if isinstance(payload, list):
        for volcano in payload:
            if str(volcano.get("ga_code", "")).upper() == code:
                return str(volcano.get("ga_nama_gapi", "")).strip().lower() == name.strip().lower()
    return False


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Muat data seed MAGMA ke basis data")
    parser.add_argument("--code", help="Kode gunung api (default dari VOLCANO_CODE)")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    settings = get_settings()
    code = (args.code or settings.volcano_code).upper()

    create_all()
    with SessionLocal() as session:
        try:
            stats = load(code, session, settings.seed_dir)
        except FileNotFoundError as exc:
            print(f"GAGAL: {exc}", file=sys.stderr)
            return 1

    print(
        f"Load {code} selesai: {stats['reports']} laporan baru, "
        f"{stats['seismic']} baris seri baru, {stats['levels']} riwayat level baru, "
        f"{stats['skipped']} dilewati."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
