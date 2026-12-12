"""Regresi pemilihan laporan harian.

Memastikan:
  * laporan periodik (mis. 12:00) dan laporan harian (24:00) pada tanggal yang
    sama tidak dihitung ganda,
  * laporan 24:00 diutamakan saat tersedia,
  * urutan tanggal naik dan konsisten.
"""

from __future__ import annotations

from datetime import date, datetime, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.analysis.series import _pick_daily_reports, build_daily_series
from app.db import Base
from app.models import SeismicSeries, VolcanoReport


def _session() -> Session:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    return Session(engine)


def _add_report(session: Session, notice: str, day: date, level: int = 2) -> None:
    ts = datetime(day.year, day.month, day.day, tzinfo=timezone.utc)
    session.add(
        VolcanoReport(
            code="TST",
            volcano_name="Gunung Uji",
            noticenumber=notice,
            report_date=day,
            report_ts=ts,
            level=level,
        )
    )


def _add_series(session: Session, notice: str, day: date, qtype: str, count: int) -> None:
    session.add(
        SeismicSeries(
            code="TST",
            noticenumber=notice,
            report_date=day,
            quake_type=qtype,
            count=count,
        )
    )


def test_periodic_and_daily_not_double_counted():
    session = _session()
    day = date(2026, 1, 5)
    _add_report(session, "202601051200", day)
    _add_report(session, "202601052400", day)
    session.commit()

    chosen = _pick_daily_reports(session, "TST")
    assert len(chosen) == 1, "satu tanggal harus menghasilkan satu laporan harian"
    assert chosen[0].noticenumber == "202601052400"


def test_daily_series_one_row_per_date():
    session = _session()
    d1 = date(2026, 1, 5)
    d2 = date(2026, 1, 6)
    for day in (d1, d2):
        base = day.strftime("%Y%m%d")
        _add_report(session, f"{base}1200", day)
        _add_report(session, f"{base}2400", day)
        _add_series(session, f"{base}1200", day, "Guguran", 10)
        _add_series(session, f"{base}2400", day, "Guguran", 7)
    session.commit()

    series = build_daily_series(session, "TST")
    assert len(series) == 2
    assert series.dates == [d1, d2]
    # Laporan 24:00 yang dipakai, bukan laporan 12:00 yang tumpang tindih.
    assert series.notices == ["202601052400", "202601062400"]
    assert [sum(row) for row in series.matrix] == [7.0, 7.0]


def test_single_periodic_report_is_kept():
    session = _session()
    day = date(2026, 2, 1)
    _add_report(session, "202602011200", day)
    _add_series(session, "202602011200", day, "Hembusan", 3)
    session.commit()

    series = build_daily_series(session, "TST")
    assert len(series) == 1
    assert series.notices == ["202602011200"]


def test_later_notice_wins_when_no_daily_report():
    session = _session()
    day = date(2026, 3, 1)
    _add_report(session, "202603010600", day)
    _add_report(session, "202603011800", day)
    session.commit()

    chosen = _pick_daily_reports(session, "TST")
    assert len(chosen) == 1
    assert chosen[0].noticenumber == "202603011800"
