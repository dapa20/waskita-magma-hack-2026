"""Auto-SitRep: susun draf laporan situasi & imbauan dari fakta terstruktur.

Mesin teks memakai template deterministik (Jinja2), bukan model bahasa generatif.
Alasannya sesuai Ketentuan Teknis bagian 8: setiap angka pada laporan harus cocok
dengan sumber. Template menjamin angka tidak pernah "dikarang".

Setiap angka pada keluaran diberi nomor dan ditautkan ke sumbernya lewat
`facts`, sehingga panel sumber di UI bisa menampilkannya.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime

from jinja2 import Environment, StrictUndefined

TEMPLATE = """LAPORAN SITUASI — {{ volcano_name|upper }} ({{ volcano_code }})
Disusun: {{ generated_at }} · Data MAGMA: {{ report_date }}

1. TINGKAT AKTIVITAS
   Status resmi: {{ level_label }} (berlaku sejak {{ since_date }}). [1]

2. KEGEMPAAN 24 JAM TERAKHIR
   Total {{ seismic_total }} kejadian gempa tercatat pada laporan {{ notice_time }}. [2]
{%- for row in seismic_rows %}
   - {{ row.quake_type }}: {{ row.count }} kali
{%- endfor %}
{%- if not seismic_complete %}
   Catatan: laporan hari ini belum mencakup 24 jam penuh.
{%- endif %}

3. PEMBANDING HISTORIS
{%- if analog_available %}
   Pola {{ window }} hari terakhir paling mirip dengan periode {{ analog_start }}–{{ analog_end }}
   (skor kemiripan {{ analog_similarity }}%). Setelah periode itu, level {{ analog_level_from }}
   {{ "menjadi " ~ analog_level_to if analog_level_to != analog_level_from else "tetap" }}. [3]
   Skor ini menunjukkan kesamaan pola data, bukan peluang kejadian.
{%- else %}
   Belum ada pembanding historis yang layak ditampilkan.
{%- endif %}

4. PERKIRAAN DAMPAK (simulasi, bukan status resmi)
   Pada skenario {{ impact_label }}, {{ impact_count }} kecamatan dengan perkiraan
   {{ impact_population }} jiwa berada di dalam zona terdampak. [4]

5. REKOMENDASI RESMI PVMBG
{{ rekomendasi }}

---
Sumber: MAGMA Indonesia, PVMBG. Dokumen ini bukan kanal peringatan resmi PVMBG.
Draf ini wajib ditinjau dan disetujui petugas sebelum disebarkan.
"""


@dataclass
class SitrepResult:
    text: str
    facts: list[dict[str, object]]
    generated_at: str


def _level_label(level: int | None) -> str:
    return {
        1: "Level I (Normal)",
        2: "Level II (Waspada)",
        3: "Level III (Siaga)",
        4: "Level IV (Awas)",
    }.get(level or 0, "Tidak diketahui")


def build_sitrep(
    *,
    volcano_code: str,
    volcano_name: str,
    level: int | None,
    since_date: date | None,
    report_date: date | None,
    notice_time: str,
    seismic_rows: list[dict[str, object]],
    seismic_total: int,
    seismic_complete: bool,
    rekomendasi: str | None,
    analog: dict[str, object] | None,
    impact_step: dict[str, object] | None,
    facts: list[dict[str, object]],
) -> SitrepResult:
    analog = analog or {}
    impact_step = impact_step or {}

    environment = Environment(undefined=StrictUndefined, trim_blocks=False, lstrip_blocks=False)
    template = environment.from_string(TEMPLATE)

    text = template.render(
        volcano_name=volcano_name,
        volcano_code=volcano_code,
        generated_at=datetime.now().strftime("%d-%m-%Y %H:%M"),
        report_date=report_date.isoformat() if report_date else "—",
        level_label=_level_label(level),
        since_date=since_date.isoformat() if since_date else "—",
        seismic_total=seismic_total,
        notice_time=notice_time,
        seismic_rows=seismic_rows,
        seismic_complete=seismic_complete,
        analog_available=bool(analog.get("matches")),
        window=analog.get("window", 0),
        analog_start=analog.get("match_start", "—"),
        analog_end=analog.get("match_end", "—"),
        analog_similarity=analog.get("similarity", 0),
        analog_level_from=_level_label(analog.get("level_start")),
        analog_level_to=_level_label(analog.get("level_end")),
        impact_label=impact_step.get("label", "—"),
        impact_count=impact_step.get("count", 0),
        impact_population=impact_step.get("population", 0),
        rekomendasi=(rekomendasi or "Tidak ada rekomendasi terbaru.").strip(),
    )

    return SitrepResult(
        text=text.strip(),
        facts=facts,
        generated_at=datetime.now().isoformat(timespec="seconds"),
    )
