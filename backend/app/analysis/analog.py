"""Analog Engine: cari kejadian historis yang polanya paling mirip kondisi kini.

Pendekatan
----------
1. Bangun matriks harian (tanggal x jenis gempa) untuk satu gunung api.
2. Normalisasi tiap jenis gempa dengan z-score memakai statistik seluruh riwayat
   gunung itu, supaya jenis dengan angka besar (Guguran) tidak mendominasi.
3. Jendela "kondisi kini" dibandingkan dengan semua jendela historis berukuran
   sama memakai Dynamic Time Warping (toleran pergeseran & beda kecepatan pola).
4. Skor kemiripan = 100 / (1 + jarak_rata_rata_per_dimensi). Bukan probabilitas.
5. Kandidat yang tumpang tindih dibuang agar satu kejadian muncul sekali.
6. Untuk tiap analog, ambil "apa yang terjadi setelahnya": perubahan level resmi
   dan puncak kegempaan pada horizon berikutnya.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date

import numpy as np
from dtaidistance import dtw, dtw_ndim
from sqlalchemy.orm import Session

from .series import DailySeries, build_daily_series

MIN_WINDOW = 5
MAX_WINDOW = 96
DEFAULT_WINDOW = 14
DEFAULT_HORIZON = 14
MIN_HISTORY = 40
_HAS_FAST_DTW = dtw.dtw_cc is not None


@dataclass
class AnalogMatch:
    end_date: date
    start_date: date
    similarity: float
    distance: float
    peak_total: float
    peak_date: date | None
    peak_days_after: int | None
    level_start: int | None
    level_end: int | None
    level_changes: list[dict[str, object]] = field(default_factory=list)
    notice: str | None = None


@dataclass
class AnalogResult:
    window: int
    horizon: int
    current_start: date | None
    current_end: date | None
    matches: list[AnalogMatch]
    sample_size: int
    confidence: str
    note: str


def _zscore(matrix: np.ndarray) -> np.ndarray:
    mean = matrix.mean(axis=0)
    std = matrix.std(axis=0)
    std[std < 1e-6] = 1.0
    return (matrix - mean) / std


def _distance(a: np.ndarray, b: np.ndarray) -> float:
    """DTW multivariat pada data yang sudah dinormalisasi (bentuk: dim x panjang)."""
    if a.shape[1] < 2 or b.shape[1] < 2:
        return float(np.abs(a - b).mean() * a.shape[1])
    a64 = a.astype(np.float64)
    b64 = b.astype(np.float64)
    if _HAS_FAST_DTW:
        return float(dtw_ndim.distance_fast(a64, b64))
    return float(dtw_ndim.distance(a64, b64))


def _level_changes(
    series: DailySeries, start: int, stop: int
) -> tuple[int | None, int | None, list[dict[str, object]]]:
    window_levels = series.levels[start:stop]
    known = [(i, lvl) for i, lvl in enumerate(window_levels) if lvl is not None]
    if not known:
        return None, None, []
    level_start = known[0][1]
    level_end = known[-1][1]
    changes: list[dict[str, object]] = []
    previous = level_start
    for index, level in known[1:]:
        if level != previous:
            changes.append(
                {"date": series.dates[start + index].isoformat(), "from": previous, "to": level}
            )
            previous = level
    return level_start, level_end, changes


def find_analogs(
    session: Session,
    code: str,
    *,
    window: int = DEFAULT_WINDOW,
    horizon: int = DEFAULT_HORIZON,
    top_k: int = 3,
    exclude_last: int = 1,
) -> AnalogResult:
    window = max(MIN_WINDOW, min(int(window), MAX_WINDOW))
    horizon = max(1, min(int(horizon), 60))

    series = build_daily_series(session, code)
    total_days = len(series)
    if total_days < MIN_HISTORY or total_days < window + horizon + 10:
        return AnalogResult(
            window=window,
            horizon=horizon,
            current_start=None,
            current_end=None,
            matches=[],
            sample_size=total_days,
            confidence="rendah",
            note=(
                f"Riwayat data hanya {total_days} hari; minimal {MIN_HISTORY} hari "
                "agar pencarian analog layak ditampilkan."
            ),
        )

    matrix = np.array(series.matrix, dtype=np.float64)
    normalized = _zscore(matrix)

    current_end = total_days - exclude_last
    current_start = current_end - window
    if current_start < 0:
        current_start = 0
    query = normalized[current_start:current_end].T

    last_candidate_end = current_start - horizon
    if last_candidate_end < window:
        return AnalogResult(
            window=window,
            horizon=horizon,
            current_start=series.dates[current_start] if current_start < total_days else None,
            current_end=series.dates[current_end - 1] if current_end > 0 else None,
            matches=[],
            sample_size=0,
            confidence="rendah",
            note="Riwayat belum cukup panjang untuk membandingkan dengan jendela historis.",
        )

    candidates: list[tuple[float, int, int]] = []
    for start in range(0, last_candidate_end - window + 1):
        stop = start + window
        candidate = normalized[start:stop].T
        candidates.append((_distance(query, candidate), start, stop))

    candidates.sort(key=lambda item: item[0])
    worst_distance = candidates[-1][0] if candidates else 1.0

    selected: list[tuple[float, int, int]] = []
    for distance, start, stop in candidates:
        if any(not (stop <= other_start or start >= other_stop) for _, other_start, other_stop in selected):
            continue
        selected.append((distance, start, stop))
        if len(selected) >= top_k:
            break

    totals = series.totals()
    matches: list[AnalogMatch] = []
    for distance, start, stop in selected:
        # Skor relatif terhadap rentang jarak seluruh kandidat pada pencarian ini:
        # 100% = pola paling mirip yang mungkin, 0% = paling tidak mirip.
        similarity = 100.0 * (1.0 - distance / worst_distance) if worst_distance > 0 else 0.0
        similarity = max(0.0, min(100.0, similarity))

        after_stop = min(total_days, stop + horizon)
        peak_index: int | None = None
        peak_value = 0.0
        for index in range(stop, after_stop):
            if totals[index] > peak_value:
                peak_value = totals[index]
                peak_index = index

        level_start, level_end, changes = _level_changes(series, start, stop)
        _, level_after, _ = _level_changes(series, stop, after_stop)
        if level_after is not None:
            level_end = level_after

        matches.append(
            AnalogMatch(
                end_date=series.dates[stop - 1],
                start_date=series.dates[start],
                similarity=round(similarity, 1),
                distance=round(distance, 3),
                peak_total=round(peak_value, 0),
                peak_date=series.dates[peak_index] if peak_index is not None else None,
                peak_days_after=(
                    (series.dates[peak_index] - series.dates[stop - 1]).days
                    if peak_index is not None
                    else None
                ),
                level_start=level_start,
                level_end=level_end,
                level_changes=changes,
                notice=series.notices[stop - 1],
            )
        )

    if len(matches) >= 3:
        confidence = "tinggi" if total_days >= 400 else "sedang"
    elif matches:
        confidence = "sedang" if total_days >= 400 else "rendah"
    else:
        confidence = "rendah"

    note = (
        "Skor kemiripan relatif terhadap seluruh jendela historis yang diuji "
        f"({len(candidates)} jendela); bukan peluang kejadian. "
        f"Basis: {total_days} hari riwayat, {len(series.types)} jenis gempa."
    )

    return AnalogResult(
        window=window,
        horizon=horizon,
        current_start=series.dates[current_start],
        current_end=series.dates[current_end - 1],
        matches=matches,
        sample_size=total_days,
        confidence=confidence,
        note=note,
    )
