"""Time Machine: putar ulang kejadian masa lalu seolah berlangsung langsung.

Prinsip anti-kebocoran informasi masa depan
-------------------------------------------
Pada setiap langkah waktu T, Analog Engine hanya boleh memakai data sampai T:
  * statistik normalisasi (mean/std) dihitung dari hari-hari <= T,
  * kandidat jendela historis hanya yang berakhir sebelum awal jendela query.

Kejadian didefinisikan dari klaster puncak kegempaan, karena data MAGMA untuk
Merapi memiliki level aktivitas datar dan arsip VEN kosong. Jadi "kejadian"
di sini adalah lonjakan kegempaan nyata, bukan klaim letusan.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

import numpy as np
from sqlalchemy.orm import Session

from .analog import _distance
from .series import DailySeries, build_daily_series

DEFAULT_WINDOW = 14
DEFAULT_THRESHOLD = 70.0
DEFAULT_PERCENTILE = 90.0
DEFAULT_GAP_DAYS = 5
DEFAULT_LEAD = 14
DEFAULT_TAIL = 7
DEFAULT_MAX_EVENTS = 6


@dataclass
class TimeMachineEvent:
    start_idx: int
    end_idx: int
    peak_idx: int
    peak_total: float
    peak_date: date
    start_date: date
    end_date: date
    days: int

    def as_dict(self) -> dict[str, object]:
        return {
            "id": self.start_date.isoformat(),
            "start_date": self.start_date.isoformat(),
            "end_date": self.end_date.isoformat(),
            "peak_date": self.peak_date.isoformat(),
            "peak_total": round(self.peak_total, 0),
            "days": self.days,
        }


def _stats_upto(matrix: np.ndarray, end_index: int) -> tuple[np.ndarray, np.ndarray]:
    """Statistik per jenis gempa memakai baris [0, end_index) saja."""
    window = matrix[:end_index]
    mean = window.mean(axis=0)
    std = window.std(axis=0)
    std[std < 1e-6] = 1.0
    return mean, std


def derive_events(
    series: DailySeries,
    *,
    percentile: float = DEFAULT_PERCENTILE,
    gap_days: int = DEFAULT_GAP_DAYS,
    lead: int = DEFAULT_LEAD,
    tail: int = DEFAULT_TAIL,
    max_events: int = DEFAULT_MAX_EVENTS,
) -> list[TimeMachineEvent]:
    """Deteksi kejadian dari klaster hari-hari dengan kegempaan tinggi."""
    total_days = len(series)
    if total_days == 0:
        return []

    totals = series.totals()
    array = np.array(totals, dtype=np.float64)
    if array.max() <= 0:
        return []

    cutoff = float(np.percentile(array, percentile))
    hot = [index for index, value in enumerate(totals) if value > 0 and value >= cutoff]
    if not hot:
        hot = [int(np.argmax(array))]

    clusters: list[list[int]] = []
    current = [hot[0]]
    for index in hot[1:]:
        if index - current[-1] <= gap_days:
            current.append(index)
        else:
            clusters.append(current)
            current = [index]
    clusters.append(current)

    events: list[TimeMachineEvent] = []
    for cluster in clusters:
        peak_idx = max(cluster, key=lambda i: totals[i])
        start_idx = max(0, cluster[0] - lead)
        end_idx = min(total_days - 1, cluster[-1] + tail)
        events.append(
            TimeMachineEvent(
                start_idx=start_idx,
                end_idx=end_idx,
                peak_idx=peak_idx,
                peak_total=totals[peak_idx],
                peak_date=series.dates[peak_idx],
                start_date=series.dates[start_idx],
                end_date=series.dates[end_idx],
                days=end_idx - start_idx + 1,
            )
        )

    events.sort(key=lambda event: event.peak_total, reverse=True)
    events = events[:max_events]
    events.sort(key=lambda event: event.start_date)
    return events


def list_events(session: Session, code: str) -> list[TimeMachineEvent]:
    return derive_events(build_daily_series(session, code))


def _rows(series: DailySeries, start_idx: int, end_idx: int) -> list[dict[str, object]]:
    rows: list[dict[str, object]] = []
    for index in range(start_idx, end_idx + 1):
        values = series.matrix[index]
        by_type = {
            series.types[i]: int(values[i])
            for i in range(len(series.types))
            if values[i] > 0
        }
        notice = series.notices[index]
        rows.append(
            {
                "date": series.dates[index].isoformat(),
                "total": int(sum(values)),
                "by_type": by_type,
                "complete": notice.endswith("2400"),
                "level": series.levels[index],
            }
        )
    return rows


def _level_changes(series: DailySeries, start_idx: int, end_idx: int) -> list[dict[str, object]]:
    changes: list[dict[str, object]] = []
    previous: int | None = None
    for index in range(start_idx, end_idx + 1):
        level = series.levels[index]
        if level is None:
            continue
        if previous is not None and level != previous:
            changes.append(
                {"date": series.dates[index].isoformat(), "from": previous, "to": level}
            )
        previous = level
    return changes


def replay_event(
    series: DailySeries,
    start_idx: int,
    end_idx: int,
    *,
    window: int = DEFAULT_WINDOW,
    threshold: float = DEFAULT_THRESHOLD,
) -> dict[str, object]:
    """Putar ulang satu kejadian, tanpa memakai data setelah tiap langkah waktu."""
    window = max(3, min(int(window), 96))
    total_days = len(series)
    if total_days == 0 or start_idx < 0 or end_idx >= total_days or start_idx > end_idx:
        return {"steps": [], "rows": [], "crossed_at": None, "level_changes": []}

    matrix = np.array(series.matrix, dtype=np.float64)
    totals = series.totals()
    steps: list[dict[str, object]] = []
    crossed_at: str | None = None

    for cursor in range(start_idx, end_idx + 1):
        query_start = cursor - window + 1
        similarity: float | None = None
        crossed = False

        if query_start >= 0:
            mean, std = _stats_upto(matrix, cursor + 1)
            normalized = (matrix - mean) / std
            query = normalized[query_start : cursor + 1].T

            distances: list[float] = []
            for candidate_start in range(0, query_start - window + 1):
                candidate = normalized[candidate_start : candidate_start + window].T
                distances.append(_distance(query, candidate))

            if distances:
                best = min(distances)
                worst = max(distances)
                similarity = 100.0 * (1.0 - best / worst) if worst > 0 else 0.0
                similarity = round(max(0.0, min(100.0, similarity)), 1)
                if similarity >= threshold and crossed_at is None:
                    crossed = True
                    crossed_at = series.dates[cursor].isoformat()

        notice = series.notices[cursor]
        steps.append(
            {
                "date": series.dates[cursor].isoformat(),
                "similarity": similarity,
                "level": series.levels[cursor],
                "total": int(totals[cursor]),
                "crossed": crossed,
                "complete": notice.endswith("2400"),
            }
        )

    return {
        "window": window,
        "threshold": threshold,
        "steps": steps,
        "rows": _rows(series, start_idx, end_idx),
        "crossed_at": crossed_at,
        "level_changes": _level_changes(series, start_idx, end_idx),
    }


def replay(
    session: Session,
    code: str,
    start_date: date,
    end_date: date,
    *,
    window: int = DEFAULT_WINDOW,
    threshold: float = DEFAULT_THRESHOLD,
) -> dict[str, object] | None:
    series = build_daily_series(session, code)
    if start_date not in series.dates or end_date not in series.dates:
        return None
    start_idx = series.dates.index(start_date)
    end_idx = series.dates.index(end_date)
    if start_idx > end_idx:
        return None
    return replay_event(series, start_idx, end_idx, window=window, threshold=threshold)
