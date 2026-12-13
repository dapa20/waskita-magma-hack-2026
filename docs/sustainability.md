# Rencana Keberlanjutan

Dokumen ini menjawab: apa yang terjadi setelah akses API kompetisi dinonaktifkan
(14 Desember 2026, 07.00 WIB)?

## Prinsip

WASKITA memisahkan **pengambilan data** dari **penyajian**. Data yang sudah ditarik
disimpan di basis data dan `data/seed/`, sehingga aplikasi tetap berfungsi tanpa
memanggil MAGMA.

## Mode offline

Set `OFFLINE_MODE=true` di `.env`. Aplikasi hanya membaca database, tidak memanggil
MAGMA sama sekali. Cocok untuk demo pasca-kompetisi dan lingkungan tanpa internet.

## Data yang dipertahankan

- `data/seed/var_MER.json.gz`, `status_date.json.gz`, `volcano_list.json.gz`
  (committable, cukup untuk memuat ulang basis data).
- Basis data Postgres (5.251 VAR Merapi, 2024-01-01 s/d 2026-12-11).
- Respons mentah di tabel `raw_response` untuk audit.

## Perluasan setelah kompetisi

| Kebutuhan | Cara |
|---|---|
| Kredensial baru | Ajukan ke PVMBG sebagai stakeholder; isi `.env` |
| Gunung api lain | `python -m app.ingest.seed --code SMR` lalu `load --code SMR` |
| Sumber pengganti | Ganti `magma/client.py` dengan klien sumber resmi lain |
| Paparan penduduk | Perbarui `data/gee_snapshot.json` dari WebGIS Earth Engine (WorldPop/WorldCover) |
| Analisis spasial penuh | WebGIS Earth Engine sudah terpasang di `/dampak`; peta butuh internet, metrik snapshot tetap tampil saat offline |

## Tanpa kredensial sama sekali

- UI dan seluruh analisis tetap berjalan dari data tersimpan (mode offline).
- Ingest baru dinonaktifkan; tidak ada panggilan ke API.
- Atribusi "MAGMA Indonesia, PVMBG" tetap ditampilkan sebagai sumber data historis.

## Pemeliharaan

- Audit dependensi berkala: `pip-audit`, `npm audit` (lihat `docs/security/`).
- Unit test: `pytest` di `backend/`.
- Build UI: `npm run build` di `frontend/`.

## Serah terima

- Kode sumber di repositori Git, tanpa kredensial (hanya `.env.example`).
- Dokumentasi: arsitektur, metode DTW, metode spasial, penggunaan API, komponen,
  keamanan, pengujian, dan dokumen ini.
