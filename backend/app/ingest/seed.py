"""Seed data MAGMA sekali jalan, disimpan ke data/seed/.

Jalankan dari folder backend:

    python -m app.ingest.seed --code MER --start 2023-01-01

Hasil:
  * data/seed/volcano_list.json
  * data/seed/status_date.json
  * data/seed/rektek.json
  * data/seed/var_<CODE>.json     (semua VAR dalam rentang)
  * data/seed/ven_<CODE>.json     (semua VEN dalam rentang)
  * data/seed/press_release_<CODE>.json

Checkpoint per halaman disimpan di data/seed/raw/*.jsonl (gitignored) sehingga
proses bisa dilanjutkan bila terputus tanpa meminta ulang halaman yang sudah ada.
"""

from __future__ import annotations

import argparse
import gzip
import json
import sys
from datetime import date, timedelta
from pathlib import Path
from typing import Any

from ..config import get_settings
from ..db import SessionLocal, create_all
from ..magma.client import MagmaClient, MagmaError


def _write_json(path: Path, payload: Any) -> None:
    """Tulis JSON terkompresi (.json.gz) agar repo tetap ringan."""
    path.parent.mkdir(parents=True, exist_ok=True)
    target = path.with_suffix(path.suffix + ".gz")
    with gzip.open(target, "wt", encoding="utf-8", compresslevel=9) as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=1)


def _read_jsonl(path: Path) -> list[list[Any]]:
    if not path.exists():
        return []
    pages: list[list[Any]] = []
    with path.open(encoding="utf-8") as handle:
        for line in handle:
            line = line.strip()
            if line:
                pages.append(json.loads(line))
    return pages


def _append_jsonl(path: Path, items: list[Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(items, ensure_ascii=False) + "\n")


def _last_page(payload: dict[str, Any]) -> int | None:
    if isinstance(payload.get("last_page"), int):
        return payload["last_page"]
    meta = payload.get("meta")
    if isinstance(meta, dict) and isinstance(meta.get("last_page"), int):
        return meta["last_page"]
    return None


def _fetch_pages(
    client: MagmaClient,
    path: str,
    params: dict[str, Any],
    checkpoint: Path,
) -> list[Any]:
    """Ambil semua halaman; lanjutkan dari checkpoint bila ada."""
    pages = _read_jsonl(checkpoint)
    page = len(pages) + 1
    items_flat: list[Any] = [item for page_items in pages for item in page_items]
    if pages:
        print(f"  resume {path} dari halaman {page} ({len(items_flat)} item tersimpan)")

    while True:
        payload = client.get(path, {**params, "page": page})
        items = payload.get("data") or []
        last = _last_page(payload)
        _append_jsonl(checkpoint, items)
        items_flat.extend(items)
        print(f"  {path} hal {page}/{last if last else '?'} -> {len(items)} item")
        if not items or last is None or page >= last:
            break
        page += 1

    return items_flat


def _date_windows(start: str, end: str, days: int = 45) -> list[tuple[str, str]]:
    """Pecah rentang tanggal jadi jendela kecil.

    Pagination dalam (ratusan halaman) memicu error 500 di server MAGMA, jadi
    setiap jendela diambil dari halaman 1 dan hasilnya digabung + dideduplikasi.
    """
    cursor = date.fromisoformat(start)
    stop = date.fromisoformat(end)
    windows: list[tuple[str, str]] = []
    while cursor <= stop:
        window_end = min(cursor + timedelta(days=days - 1), stop)
        windows.append((cursor.isoformat(), window_end.isoformat()))
        cursor = window_end + timedelta(days=1)
    return windows


def _span_days(start: str, end: str) -> int:
    return (date.fromisoformat(end) - date.fromisoformat(start)).days + 1


def _fetch_windowed(
    client: MagmaClient,
    path: str,
    base_params: dict[str, Any],
    raw_dir: Path,
    prefix: str,
    start: str,
    end: str,
) -> list[Any]:
    """Ambil per jendela; bila satu jendela gagal, belah dua sampai 2 hari.

    Beberapa halaman tertentu konsisten menghasilkan 500 di server MAGMA. Dengan
    membelah jendela, kegagalan terisolasi ke rentang sekecil mungkin.
    """
    collected: list[Any] = []
    stack: list[tuple[str, str]] = list(reversed(_date_windows(start, end)))

    while stack:
        window_start, window_end = stack.pop()
        try:
            items = _fetch_pages(
                client,
                path,
                {**base_params, "start_date": window_start, "end_date": window_end},
                raw_dir / f"{prefix}_{window_start}_{window_end}.jsonl",
            )
            collected.extend(items)
        except MagmaError as exc:
            if _span_days(window_start, window_end) <= 2:
                print(f"  LEWATI {window_start}..{window_end}: {exc}")
                continue
            cursor = date.fromisoformat(window_start)
            stop = date.fromisoformat(window_end)
            midpoint = cursor + timedelta(days=_span_days(window_start, window_end) // 2)
            left = (cursor.isoformat(), (midpoint - timedelta(days=1)).isoformat())
            right = (midpoint.isoformat(), stop.isoformat())
            print(f"  belah {window_start}..{window_end} -> {left} + {right}")
            stack.append(right)
            stack.append(left)

    return collected


def _dedupe(items: list[Any], key) -> list[Any]:
    seen: set[Any] = set()
    unique: list[Any] = []
    for item in items:
        try:
            value = key(item)
        except (KeyError, TypeError):
            value = None
        if value is None or value in seen:
            continue
        seen.add(value)
        unique.append(item)
    return unique


def seed(args: argparse.Namespace) -> int:
    settings = get_settings()
    code = (args.code or settings.volcano_code).upper()
    start = args.start or settings.backfill_start
    # API menolak end_date = hari ini ("Date must be before today").
    max_end = (date.today() - timedelta(days=1)).isoformat()
    end = min(args.end or max_end, max_end)
    seed_dir = settings.seed_dir
    raw_dir = seed_dir / "raw"

    create_all()

    with SessionLocal() as session, MagmaClient(session, settings) as client:
        token = client.login(force=args.force_login)
        print(
            f"Login OK. Token berlaku sampai {token.expired_at} "
            f"(cooldown {settings.login_cooldown_minutes} menit antar login)."
        )

        if not args.only or "meta" in args.only:
            volcano_list = client.get("/api/v2/volcano/list")
            _write_json(seed_dir / "volcano_list.json", volcano_list)
            print(f"  volcano/list -> {len(volcano_list)} gunung api")

            status_date = client.get("/api/v2/volcano/list/status-date")
            _write_json(seed_dir / "status_date.json", status_date)

            rektek = client.get("/api/v2/geohazard-dashboard/rektek")
            _write_json(seed_dir / "rektek.json", rektek)

        if not args.only or "var" in args.only:
            print(f"Backfill VAR {code} {start}..{end}")
            reports = _fetch_windowed(
                client,
                "/api/v2/volcano/var/filter",
                {"code": code},
                raw_dir,
                f"var_{code}",
                start,
                end,
            )
            reports = _dedupe(
                reports, lambda item: (item.get("laporan_terakhir") or {}).get("noticenumber")
            )
            reports.sort(
                key=lambda item: (item.get("laporan_terakhir") or {}).get("noticenumber") or "",
                reverse=True,
            )
            _write_json(
                seed_dir / f"var_{code}.json",
                {"code": code, "start": start, "end": end, "reports": reports},
            )
            print(f"  total VAR: {len(reports)} laporan")

        if not args.only or "ven" in args.only:
            print(f"Backfill VEN {code} {start}..{end}")
            events = _fetch_windowed(
                client,
                "/api/v2/volcano/ven/filter",
                {"code": code},
                raw_dir,
                f"ven_{code}",
                start,
                end,
            )
            events = _dedupe(events, lambda item: item.get("id"))
            _write_json(
                seed_dir / f"ven_{code}.json",
                {"code": code, "start": start, "end": end, "events": events},
            )
            print(f"  total VEN: {len(events)} kejadian")

        if not args.only or "press" in args.only:
            print(f"Laporan khusus {code}")
            press = _fetch_pages(
                client,
                "/api/v2/press-release",
                {"volcode": code, "limit": 100},
                raw_dir / f"press_{code}.jsonl",
            )
            _write_json(
                seed_dir / f"press_release_{code}.json",
                {"code": code, "reports": press},
            )
            print(f"  total laporan khusus: {len(press)}")

    print("Seed selesai.")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Seed data MAGMA ke data/seed/")
    parser.add_argument("--code", help="Kode gunung api (default dari VOLCANO_CODE)")
    parser.add_argument("--start", help="Tanggal awal YYYY-MM-DD (default BACKFILL_START)")
    parser.add_argument("--end", help="Tanggal akhir YYYY-MM-DD (default hari ini)")
    parser.add_argument(
        "--only",
        nargs="+",
        choices=["meta", "var", "ven", "press"],
        help="Batasi langkah yang dijalankan",
    )
    parser.add_argument("--force-login", action="store_true", help="Paksa login walau cooldown aktif")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        return seed(args)
    except MagmaError as exc:
        print(f"GAGAL: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
