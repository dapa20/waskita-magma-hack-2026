"""Regresi Analog Engine pada instalasi dtaidistance tanpa library C."""

import numpy as np

from app.analysis import analog


def test_distance_falls_back_when_c_library_is_unavailable(monkeypatch):
    monkeypatch.setattr(analog, "_HAS_FAST_DTW", False)
    a = np.array([[0.0, 1.0, 2.0], [2.0, 1.0, 0.0]])
    b = np.array([[0.0, 1.5, 2.0], [2.0, 0.5, 0.0]])

    result = analog._distance(a, b)

    assert np.isfinite(result)
    assert result >= 0
