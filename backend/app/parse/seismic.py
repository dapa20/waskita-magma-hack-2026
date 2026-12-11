"""Parser teks laporan aktivitas gunung api MAGMA menjadi data terstruktur.

API MAGMA tidak menyediakan deret waktu numerik. Data kegempaan datang sebagai
kalimat bebas, misalnya:

    "21 kali gempa Hembusan dengan amplitudo 7.8-29.0 mm dan lama gempa 20.0-54.0 detik."
    "1 kali gempa Tremor Menerus dengan amplitudo 1.0-9.0 mm, dominan 3.0 mm."
    "1 kali Tremor Non-Harmonik dengan amplitudo 9.7 mm dan lama gempa 118.0 detik."

Modul ini mengubahnya menjadi baris (jenis gempa, jumlah, amplitudo, durasi).
Parser bersifat murni (tanpa I/O) supaya mudah diuji.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

# Kalimat dipisah pada titik yang diikuti spasi. Teks MAGMA memakai ". " antar kalimat.
_SENTENCE_SPLIT = re.compile(r"(?<=\.)\s+")

_COUNT_RE = re.compile(
    r"(\d+)\s+kali\s+(?:gempa\s+)?(.+?)(?=\s+dengan\b|[,.]|$)",
    re.IGNORECASE,
)
_AMP_RE = re.compile(
    r"amplitudo(?:\s+maksimum)?\s+(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*mm",
    re.IGNORECASE,
)
_DUR_RE = re.compile(
    r"(?:lama gempa|durasi(?:\s+sementara)?)\s*[+\-/]*\s*"
    r"(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*detik",
    re.IGNORECASE,
)
_RADIUS_KEYWORD_RE = re.compile(r"(?:radius|sejauh)", re.IGNORECASE)
_KM_RE = re.compile(
    r"(\d+(?:[.,]\d+)?)(?:\s*-\s*(\d+(?:[.,]\d+)?))?\s*km",
    re.IGNORECASE,
)

_CANONICAL_TYPES = {
    "hembusan": "Hembusan",
    "embusan": "Hembusan",
    "hembusan/embusan": "Hembusan",
    "tektonik jauh": "Tektonik Jauh",
    "tektonik lokal": "Tektonik Lokal",
    "tektonik": "Tektonik",
    "letusan/erupsi": "Letusan/Erupsi",
    "letusan": "Letusan/Erupsi",
    "erupsi": "Letusan/Erupsi",
    "guguran": "Guguran",
    "awan panas guguran": "Awan Panas Guguran",
    "vulkanik dalam": "Vulkanik Dalam",
    "vulkanik dangkal": "Vulkanik Dangkal",
    "vulkanik": "Vulkanik",
    "vulkanik tektonik": "Vulkanik Tektonik",
    "low frequency": "Low Frequency",
    "tremor menerus": "Tremor Menerus",
    "tremor non-harmonik": "Tremor Non-Harmonik",
    "tremor non harmonik": "Tremor Non-Harmonik",
    "tremor harmonik": "Tremor Harmonik",
    "tremor": "Tremor",
    "hybrid/fase banyak": "Hybrid/Fase Banyak",
    "hybrid": "Hybrid/Fase Banyak",
    "tornillo": "Tornillo",
}

_EMPTY_MARKERS = {"nihil", "tidak teramati", "tidak ada", ""}


@dataclass(frozen=True)
class SeismicRecord:
    quake_type: str
    count: int
    amp_min: float | None = None
    amp_max: float | None = None
    dur_min: float | None = None
    dur_max: float | None = None


def _normalize_type(raw: str) -> str:
    key = re.sub(r"\s+", " ", raw).strip().lower()
    if key in _CANONICAL_TYPES:
        return _CANONICAL_TYPES[key]
    return re.sub(r"\s+", " ", raw).strip().title()


def _to_float(value: str | None) -> float | None:
    if value is None:
        return None
    try:
        return float(value.replace(",", "."))
    except ValueError:
        return None


def _pair(match: re.Match[str]) -> tuple[float | None, float | None]:
    low = _to_float(match.group(1))
    high = _to_float(match.group(2))
    if low is not None and high is None:
        high = low
    return low, high


def _as_sentences(deskripsi: list[str] | str | None) -> list[str]:
    if deskripsi is None:
        return []
    if isinstance(deskripsi, str):
        chunks = [deskripsi]
    else:
        chunks = [str(item) for item in deskripsi if item]

    sentences: list[str] = []
    for chunk in chunks:
        for piece in _SENTENCE_SPLIT.split(chunk):
            piece = re.sub(r"\s+", " ", piece).strip()
            if piece:
                sentences.append(piece)
    return sentences


def parse_gempa(deskripsi: list[str] | str | None) -> list[SeismicRecord]:
    """Parse deskripsi gempa menjadi daftar SeismicRecord.

    Mengembalikan list kosong untuk "Nihil" / data tidak tersedia. Baris tanpa
    angka jumlah ("... kali") diabaikan karena tidak bisa dipakai sebagai seri.
    """
    records: list[SeismicRecord] = []
    seen: set[str] = set()

    for sentence in _as_sentences(deskripsi):
        if sentence.strip().lower().rstrip(".") in _EMPTY_MARKERS:
            continue

        count_match = _COUNT_RE.search(sentence)
        if count_match is None:
            continue

        quake_type = _normalize_type(count_match.group(2))
        if not quake_type:
            continue
        count = int(count_match.group(1))

        amp_match = _AMP_RE.search(sentence)
        amp_min, amp_max = _pair(amp_match) if amp_match else (None, None)

        dur_match = _DUR_RE.search(sentence)
        dur_min, dur_max = _pair(dur_match) if dur_match else (None, None)

        # Satu kalimat bisa berisi jenis yang sama dua kali; simpan yang pertama.
        if quake_type in seen:
            continue
        seen.add(quake_type)

        records.append(
            SeismicRecord(
                quake_type=quake_type,
                count=count,
                amp_min=amp_min,
                amp_max=amp_max,
                dur_min=dur_min,
                dur_max=dur_max,
            )
        )

    return records


def parse_radius_km(text: str | None) -> float | None:
    """Ambil radius larangan terbesar (km) dari teks rekomendasi resmi.

    Contoh: "radius 3 km", "radius 2 km dan 3 km sektor selatan", "sejauh 13 km".
    Mengembalikan None bila tidak ada angka radius yang bisa dibaca.
    """
    if not text:
        return None
    values: list[float] = []
    for keyword in _RADIUS_KEYWORD_RE.finditer(text):
        window = text[keyword.end() : keyword.end() + 60]
        for match in _KM_RE.finditer(window):
            values.extend(value for value in _pair(match) if value is not None)
    return max(values) if values else None
