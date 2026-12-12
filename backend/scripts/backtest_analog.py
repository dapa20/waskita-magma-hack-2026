"""Backtesting ringan Analog Engine.

Mengukur apakah skor kemiripan punya daya beda: pada hari-hari dengan skor
tinggi, apakah kejadian puncak kegempaan lebih sering terjadi dalam horizon
dibanding hari-hari dengan skor rendah?

Metode
------
1. Bangun deret harian dan hitung ambang puncak (persentil 90 total gempa).
2. Untuk sejumlah titik uji (default tiap 30 hari), hitung skor kemiripan
   memakai jendela sebelum titik uji dan seluruh kandidat sebelumnya
   (statistik hanya dari data sampai titik uji, tanpa kebocoran masa depan).
3. Label: apakah dalam `horizon` hari setelah titik uji ada hari di atas ambang.
4. Bandingkan hit rate kelompok skor tinggi vs skor rendah.

Jalankan dari folder backend:

    python -m scripts.backtest_analog --code MER
"""

from __future__ import annotations

import argparse
import json
import statistics
import sys

import numpy as np

from app.analysis.analog import _distance
from app.analysis.series import build_daily_series
from app.db import SessionLocal

WINDOW = 14
HORIZON = 14
STEP = 30
PERCENTILE = 90.0


def _similarity_series(matrix: np.ndarray, cursor: int, window: int) -> float | None:
    """Skor kemiripan jendela berakhir di cursor, hanya memakai data <= cursor."""
    query_start = cursor - window + 1
    if query_start < window:
        return None
    history = matrix[: cursor + 1]
    mean = history.mean(axis=0)
    std = history.std(axis=0)
    std[std < 1e-6] = 1.0
    normalized = (matrix - mean) / std
    query = normalized[query_start : cursor + 1].T

    distances = [
        _distance(query, normalized[start : start + window].T)
        for start in range(0, query_start - window + 1)
    ]
    if not distances:
        return None
    best, worst = min(distances), max(distances)
    if worst <= 0:
        return 0.0
    return round(100.0 * (1.0 - best / worst), 1)


def run(code: str) -> dict[str, object]:
    with SessionLocal() as session:
        series = build_daily_series(session, code)

    total_days = len(series)
    if total_days < 120:
        return {"ok": False, "reason": f"riwayat hanya {total_days} hari"}

    matrix = np.array(series.matrix, dtype=np.float64)
    totals = np.array(series.totals(), dtype=np.float64)
    threshold = float(np.percentile(totals, PERCENTILE))

    def has_peak_after(index: int) -> bool:
        stop = min(total_days, index + 1 + HORIZON)
        return bool((totals[index + 1 : stop] > threshold).any())

    samples: list[tuple[float, bool]] = []
    for cursor in range(WINDOW * 2, total_days - HORIZON, STEP):
        score = _similarity_series(matrix, cursor, WINDOW)
        if score is None:
            continue
        samples.append((score, has_peak_after(cursor)))

    if not samples:
        return {"ok": False, "reason": "tidak ada sampel"}

    scores = [score for score, _ in samples]
    median = statistics.median(scores)
    high = [label for score, label in samples if score >= median]
    low = [label for score, label in samples if score < median]
    base = [label for _, label in samples]

    def rate(labels: list[bool]) -> float:
        return round(100.0 * sum(labels) / len(labels), 1) if labels else 0.0

    return {
        "ok": True,
        "code": code,
        "days": total_days,
        "threshold_percentile": PERCENTILE,
        "threshold_value": round(threshold, 1),
        "samples": len(samples),
        "median_score": round(median, 1),
        "base_rate": rate(base),
        "high_score_rate": rate(high),
        "low_score_rate": rate(low),
        "high_n": len(high),
        "low_n": len(low),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Backtesting ringan Analog Engine")
    parser.add_argument("--code", default=None, help="Kode gunung api (default MER)")
    parser.add_argument("--json", action="store_true", help="Cetak JSON")
    args = parser.parse_args(argv)

    result = run((args.code or "MER").upper())
    if args.json:
        print(json.dumps(result, indent=2, ensure_ascii=False))
    else:
        for key, value in result.items():
            print(f"{key}: {value}")
    return 0 if result.get("ok") else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
