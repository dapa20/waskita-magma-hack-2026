"""Unit test parser teks gempa memakai sampel nyata dari API MAGMA."""

from __future__ import annotations

import pytest

from app.parse.seismic import parse_gempa, parse_radius_km


def _by_type(records):
    return {record.quake_type: record for record in records}


def test_nihil_menghasilkan_kosong():
    assert parse_gempa(["Nihil "]) == []
    assert parse_gempa(["NIHIL"]) == []
    assert parse_gempa([""]) == []
    assert parse_gempa(None) == []


def test_hembusan_dengan_rentang():
    records = parse_gempa(
        ["4 kali gempa Hembusan dengan amplitudo 7.0-19.0 mm dan lama gempa 25.0-47.0 detik. "]
    )
    assert len(records) == 1
    record = records[0]
    assert record.quake_type == "Hembusan"
    assert record.count == 4
    assert record.amp_min == 7.0
    assert record.amp_max == 19.0
    assert record.dur_min == 25.0
    assert record.dur_max == 47.0


def test_tektonik_jauh_dengan_sp_diabaikan():
    records = parse_gempa(
        [
            "3 kali gempa Tektonik Jauh dengan amplitudo 5.8-39.0 mm, "
            "S-P 18.0-26.0 detik dan lama gempa 65.0-85.0 detik. "
        ]
    )
    record = records[0]
    assert record.quake_type == "Tektonik Jauh"
    assert record.count == 3
    assert record.amp_max == 39.0
    assert record.dur_min == 65.0
    assert record.dur_max == 85.0


def test_tektonik_lokal_nilai_tunggal():
    records = parse_gempa(
        ["1 kali gempa Tektonik Lokal dengan amplitudo 11.7 mm, S-P 4.8 detik dan lama gempa 28.0 detik. "]
    )
    record = records[0]
    assert record.quake_type == "Tektonik Lokal"
    assert record.count == 1
    assert record.amp_min == record.amp_max == 11.7
    assert record.dur_min == record.dur_max == 28.0


def test_letusan_erupsi_dinormalisasi():
    records = parse_gempa(
        ["2 kali gempa Letusan/Erupsi dengan amplitudo 39.0 mm, dan lama gempa 34.0-41.0 detik. "]
    )
    assert records[0].quake_type == "Letusan/Erupsi"
    assert records[0].count == 2


def test_tremor_menerus_tanpa_durasi():
    records = parse_gempa(
        ["1 kali gempa Tremor Menerus dengan amplitudo 1.0-9.0 mm, dominan 3.0 mm. "]
    )
    record = records[0]
    assert record.quake_type == "Tremor Menerus"
    assert record.amp_min == 1.0
    assert record.amp_max == 9.0
    assert record.dur_min is None
    assert record.dur_max is None


def test_tremor_tanpa_kata_gempa():
    records = parse_gempa(
        ["1 kali Tremor Non-Harmonik dengan amplitudo 9.7 mm dan lama gempa 118.0 detik. "]
    )
    record = records[0]
    assert record.quake_type == "Tremor Non-Harmonik"
    assert record.count == 1
    assert record.amp_min == 9.7


def test_low_frequency_dan_vulkanik_dangkal():
    records = parse_gempa(
        [
            "1 kali gempa Low Frequency dengan amplitudo 8.0 mm dan lama gempa 11.0 detik. ",
            "1 kali gempa Vulkanik Dangkal dengan amplitudo 32.0 mm dan lama gempa 10.0 detik. ",
        ]
    )
    types = _by_type(records)
    assert types["Low Frequency"].amp_min == 8.0
    assert types["Vulkanik Dangkal"].amp_min == 32.0


def test_hybrid_sp_tidak_teramati():
    records = parse_gempa(
        [
            "1 kali gempa Hybrid/Fase Banyak dengan amplitudo 25.0 mm, "
            "S-P tidak teramati dan lama gempa 8.0 detik. "
        ]
    )
    record = records[0]
    assert record.quake_type == "Hybrid/Fase Banyak"
    assert record.amp_min == 25.0
    assert record.dur_min == 8.0


def test_banyak_kalimat_sekaligus():
    deskripsi = [
        "21 kali gempa Hembusan dengan amplitudo 7.8-29.0 mm dan lama gempa 20.0-54.0 detik. ",
        "3 kali gempa Tektonik Jauh dengan amplitudo 5.8-39.0 mm, S-P 18.0-26.0 detik dan lama gempa 65.0-85.0 detik. ",
        "1 kali gempa Tektonik Lokal dengan amplitudo 11.7 mm, S-P 4.8 detik dan lama gempa 28.0 detik. ",
        "2 kali gempa Letusan/Erupsi dengan amplitudo 39.0 mm, dan lama gempa 34.0-41.0 detik. ",
        "38 kali gempa Guguran dengan amplitudo 2.0-29.0 mm dan lama gempa 50.0-87.0 detik. ",
        "2 kali gempa Vulkanik Dalam dengan amplitudo 7.8-40.0 mm, S-P 0.8-0.9 detik dan lama gempa 18.0-20.0 detik. ",
        "1 kali Tremor Non-Harmonik dengan amplitudo 9.7 mm dan lama gempa 118.0 detik. ",
    ]
    records = parse_gempa(deskripsi)
    assert len(records) == 7
    total = sum(record.count for record in records)
    assert total == 21 + 3 + 1 + 2 + 38 + 2 + 1


def test_tidak_duplikat_jenis_dalam_satu_teks():
    records = parse_gempa(
        [
            "1 kali gempa Hembusan dengan amplitudo 5.0 mm. ",
            "2 kali gempa Hembusan dengan amplitudo 6.0 mm. ",
        ]
    )
    assert len(records) == 1
    assert records[0].count == 1


def test_jenis_tak_dikenal_tetap_disimpan():
    records = parse_gempa(
        ["3 kali gempa Getaran Banjir dengan amplitudo 4.0 mm dan lama gempa 12.0 detik. "]
    )
    assert records[0].quake_type == "Getaran Banjir"
    assert records[0].count == 3


def test_parse_radius_km():
    assert parse_radius_km("tidak mendekati kawah dalam radius 3 km dari kawah aktif") == 3.0
    assert parse_radius_km("radius 2 km dan 3 km sektor selatan") == 3.0
    assert parse_radius_km("sejauh 13 km dari puncak") == 13.0
    assert parse_radius_km("tidak ada angka") is None
    assert parse_radius_km(None) is None


@pytest.mark.parametrize(
    "text,expected",
    [
        ("radius 1.5 km", 1.5),
        ("radius 2,5 km", 2.5),
        ("Radius 5 KM", 5.0),
    ],
)
def test_parse_radius_variasi_format(text, expected):
    assert parse_radius_km(text) == expected
