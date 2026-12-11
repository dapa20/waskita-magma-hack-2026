"""Pembangun deret waktu harian yang dipakai bersama oleh modul analisis."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import SeismicSeries, VolcanoReport


@dataclass
class DailySeries:
    """Matriks harian: satu baris per tanggal, satu kolom per jenis gempa."""

    dates: list[date]
    types: list[str]
    matrix: list[list[float]]
    levels: list[int | None]
    notices: list[str]

    def __len__(self) -> int:
        return len(self.dates)

    def totals(self) -> list[float]:
        return [sum(row) for row in self.matrix]

    def slice_rows(self, start: int, stop: int) -> "DailySeries":
        return DailySeries(
            dates=self.dates[start:stop],
            types=self.types,
            matrix=self.matrix[start:stop],
            levels=self.levels[start:stop],
            notices=self.notices[start:stop],
        )


def _pick_daily_reports(session: Session, code: str) -> list[VolcanoReport]:
    """Satu laporan per hari: utamakan laporan 24 jam (HHMM=2400)."""
    reports = list(
        session.scalars(
            select(VolcanoReport)
            .where(VolcanoReport.code == code)
            .order_by(VolcanoReport.noticenumber)
        )
    )
    chosen: dict[date, VolcanoReport] = {}
    for report in reports:
        current = chosen.get(report.report_date)
        if current is None:
            chosen[report.report_date] = report
        elif report.noticenumber.endswith("2400"):
            chosen[report.report_date] = report
        elif not current.noticenumber.endswith("2400") and report.noticenumber > current.noticenumber:
            chosen[report.report_date] = report
    return [chosen[day] for day in sorted(chosen)]


def build_daily_series(
    session: Session,
    code: str,
    *,
    since: date | None = None,
    until: date | None = None,
) -> DailySeries:
    """Bangun matriks harian dari hari-hari yang memiliki laporan VAR.

    Hari tanpa laporan dilewati (bukan diisi nol), karena ketiadaan laporan
    berarti data tidak tersedia, bukan berarti tidak ada gempa.
    """
    reports = _pick_daily_reports(session, code)
    if not reports:
        return DailySeries([], [], [], [], [])

    by_notice: dict[str, dict[str, float]] = {}
    rows = session.execute(
        select(
            SeismicSeries.noticenumber,
            SeismicSeries.quake_type,
            SeismicSeries.count,
        ).where(SeismicSeries.code == code)
    ).all()
    for noticenumber, quake_type, count in rows:
        bucket = by_notice.setdefault(noticenumber, {})
        bucket[quake_type] = bucket.get(quake_type, 0.0) + float(count)

    first = since or reports[0].report_date
    last = until or reports[-1].report_date
    report_by_date = {report.report_date: report for report in reports}

    all_types: set[str] = set()
    for bucket in by_notice.values():
        all_types.update(bucket)
    types = sorted(all_types)

    dates: list[date] = []
    matrix: list[list[float]] = []
    levels: list[int | None] = []
    notices: list[str] = []

    cursor = first
    while cursor <= last:
        report = report_by_date.get(cursor)
        if report is not None:
            bucket = by_notice.get(report.noticenumber, {})
            dates.append(cursor)
            matrix.append([bucket.get(quake_type, 0.0) for quake_type in types])
            levels.append(report.level)
            notices.append(report.noticenumber)
        cursor += timedelta(days=1)

    return DailySeries(dates=dates, types=types, matrix=matrix, levels=levels, notices=notices)
