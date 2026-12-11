"""Unit test Time Machine: deteksi kejadian + replay tanpa kebocoran masa depan."""

from __future__ import annotations

from datetime import date, timedelta

import numpy as np

from app.analysis.series import DailySeries
from app.analysis.timemachine import derive_events, replay_event


def make_series(totals: list[float]) -> DailySeries:
    dates = [date(2024, 1, 1) + timedelta(days=index) for index in range(len(totals))]
    matrix = [[float(value), 0.0] for value in totals]
    levels = [2] * len(totals)
    notices = [f"{day.strftime('%Y%m%d')}2400" for day in dates]
    return DailySeries(
        dates=dates,
        types=["A", "B"],
        matrix=matrix,
        levels=levels,
        notices=notices,
    )


def _totals_with_spike(length: int = 120) -> list[float]:
    totals = [5.0] * length
    for offset in range(3):
        totals[80 + offset] = 200.0
    return totals


def test_derive_events_detects_spike_cluster():
    series = make_series(_totals_with_spike())
    events = derive_events(series, percentile=90, gap_days=5, lead=14, tail=7)
    assert len(events) >= 1
    event = events[0]
    assert event.peak_total == 200.0
    assert 80 <= event.peak_idx <= 82
    assert event.start_idx <= event.peak_idx <= event.end_idx


def test_replay_steps_align_with_event_days():
    series = make_series(_totals_with_spike())
    event = derive_events(series)[0]
    result = replay_event(series, event.start_idx, event.end_idx, window=7, threshold=50)
    assert len(result["steps"]) == event.end_idx - event.start_idx + 1
    assert len(result["rows"]) == len(result["steps"])


def test_replay_similarity_bounded_and_crossed_monotonic():
    series = make_series(_totals_with_spike())
    event = derive_events(series)[0]
    result = replay_event(series, event.start_idx, event.end_idx, window=7, threshold=50)

    seen_cross = False
    for step in result["steps"]:
        similarity = step["similarity"]
        if similarity is not None:
            assert 0.0 <= similarity <= 100.0
        if step["crossed"]:
            assert not seen_cross
            seen_cross = True

    if result["crossed_at"] is not None:
        crossing = [s for s in result["steps"] if s["crossed"]]
        assert len(crossing) == 1
        assert crossing[0]["date"] == result["crossed_at"]


def test_replay_has_no_future_leakage():
    totals = _totals_with_spike()
    prefix = make_series(totals[:100])
    future = totals[:100] + [5000.0] * (len(totals) - 100)
    full = make_series(future)

    short = replay_event(prefix, 80, 85, window=7, threshold=50)
    long = replay_event(full, 80, 85, window=7, threshold=50)

    short_sim = [step["similarity"] for step in short["steps"]]
    long_sim = [step["similarity"] for step in long["steps"]]
    assert short_sim == long_sim


def test_stats_upto_uses_prefix_only():
    from app.analysis.timemachine import _stats_upto

    matrix = np.array([[1.0], [2.0], [3.0], [100.0]])
    mean, _ = _stats_upto(matrix, 3)
    assert mean[0] == np.array([1.0, 2.0, 3.0]).mean()
