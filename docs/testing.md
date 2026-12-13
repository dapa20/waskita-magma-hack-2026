# Hasil Pengujian Fungsional

Tanggal: 12 Desember 2026.

## Unit test backend

Perintah:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q
```

Hasil: **50 test lulus**.

| Berkas | Jumlah | Cakupan |
|---|---|---|
| `tests/test_parser.py` | 16 | Parsing teks gempa & radius |
| `tests/test_security.py` | 8 | Header, validasi kode, guard metode, 404 non-SPA |
| `tests/test_client.py` | 7 | Cooldown login, throttle, parsing waktu, mode offline |
| `tests/test_series.py` | 4 | Pemilihan laporan harian, tanpa hitung ganda 12:00/24:00 |
| `tests/test_timemachine.py` | 5 | Deteksi kejadian, keselarasan langkah, tanpa kebocoran masa depan |
| `tests/test_reports.py` | 7 | Filter tanggal & jenis gempa, pencarian, validasi rentang/panjang |
| `tests/test_exposure.py` | 3 | Snapshot paparan, kode tak dikenal 404, CSP frame-src GEE |

## Build frontend

```powershell
cd frontend
npm run build
```

Hasil: sukses, menghasilkan `dist/` (HTML + CSS + JS) yang disajikan backend.

## Uji endpoint

| Endpoint | Status diharapkan | Hasil |
|---|---|---|
| `GET /` | 200 (UI) | Lulus |
| `GET /ringkasan` | 200 (SPA) | Lulus |
| `GET /api/health` | 200 | Lulus |
| `GET /api/summary?code=MER` | 200 | Lulus |
| `GET /api/series?code=MER&days=14` | 200 | Lulus |
| `GET /api/analog?code=MER` | 200 | Lulus |
| `GET /api/impact?code=MER` | 200 | Lulus |
| `GET /api/sitrep?code=MER&impact_step=siaga` | 200 | Lulus |
| `GET /api/reports?code=MER&limit=5` | 200 | Lulus |
| `GET /api/reports?...&start>end` | 400 | Lulus |
| `GET /api/reports?...&q=200 karakter` | 422 | Lulus |
| `GET /api/reports?...&quake_type=<jenis>` | 200 | Lulus |
| `GET /api/analog?code=MER` (by_type) | 200 | Lulus |
| `GET /api/exposure?code=MER` | 200 (snapshot paparan) | Lulus |
| `GET /api/exposure?code=ZZZ` | 404 | Lulus |
| CSP header `frame-src https://*.earthengine.app` | ada | Lulus |
| `GET /api/timemachine/events?code=MER` | 200 (6 kejadian) | Lulus |
| `GET /api/timemachine/replay?code=MER&start&end` | 200 (80 langkah) | Lulus |
| `GET /api/does-not-exist` | 404 JSON | Lulus |

## Uji UI di browser (desktop + mobile)

Dijalankan pada `http://127.0.0.1:8000` dengan mode terang dan gelap.

| Halaman | Diperiksa | Hasil |
|---|---|---|
| Landing `/` | Hero, 4 modul, CTA, logo | Lulus |
| Ringkasan `/ringkasan` | Judul gempa dinamis, badge umur data, kelengkapan %, perbandingan periode, distribusi, peta | Lulus |
| Analog `/analog` | Legenda + sumbu grafik, panel metode, timeline | Lulus |
| Impact `/dampak` | Iframe WebGIS GEE termuat (cross-origin), 4 metrik snapshot, tautan layar penuh, banner caveat | Lulus |
| Auto-SitRep `/sitrep` | Label skenario, isi identitas, tombol setujui, PDF | Lulus |
| Time Machine `/timemachine` | Pemilih kejadian, putar/jeda, slider | Lulus |
| Laporan `/laporan` | Pencarian, filter tanggal, detail, ekspor CSV, tautan sumber | Lulus |

Responsivitas: viewport 390x844 tanpa overflow horizontal di semua halaman.
Mode gelap: warna pill umur data, kartu, dan teks terbaca.

## Catatan

- Model bahasa tidak dipakai untuk menyusun laporan; SitRep deterministik.
- Angka penduduk masih perkiraan tingkat kecamatan (lihat `docs/methods-spatial.md`).
