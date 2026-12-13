# WASKITA

Dashboard pendukung keputusan gunung api berbasis **MAGMA Open API v2 (PVMBG)**.
"Belajar dari letusan masa lalu untuk menyelamatkan hari ini."

> Aplikasi ini **bukan** kanal peringatan resmi PVMBG. Status dan rekomendasi
> selalu dikutip apa adanya dari MAGMA Indonesia; keputusan tetap pada ahli Badan Geologi.

## Status progres

| Milestone | Isi | Status |
|---|---|---|
| M1 | Scaffold, klien API (token cache + throttle + 429), parser teks gempa, seed 2,8 tahun, API `/summary` & `/series` | **Selesai** |
| M2 | Analog Engine (DTW), Impact Simulator, Auto-SitRep, UI React 5 halaman | **Selesai** |
| M2c | Time Machine: putar ulang kejadian masa lalu tanpa kebocoran masa depan | **Selesai** |
| M3 | Hardening + audit dependensi | **Selesai** |
| M3b | Video demo + deploy (Vercel + Neon) | **Selesai** |

Live Demo: <https://waskita-magma-hack-2026.vercel.app/>

Data: **5.251 VAR Merapi** (2024-01-01 s/d 2026-12-11), **15.067 baris seri gempa**
hasil parsing, 13 jenis gempa, riwayat level aktivitas, dan 22 kecamatan yang sudah
diperkaya zona KRB resmi dari endpoint publik `my-location`.

## Struktur

```
waskita/
├─ run.ps1                      # satu perintah: DB + API + UI
├─ docker-compose.yml           # PostGIS 16-3.4 (host port 5433) + backend
├─ Dockerfile                   # container build (FastAPI + frontend/dist)
├─ vercel.json                  # routing Vercel (frontend + /api serverless)
├─ requirements.txt             # dependensi runtime Python (root)
├─ api/
│  └─ index.py                  # entrypoint FastAPI untuk Vercel Serverless
├─ .env                         # kredensial (gitignored) — JANGAN commit
├─ .env.example                 # template konfigurasi
├─ data/
│  ├─ seed/                     # hasil seed (committable)
│  │  └─ raw/                   # checkpoint per halaman (gitignored)
│  └─ kecamatan_merapi.json     # centroid + penduduk + zona KRB
├─ backend/
│  ├─ requirements.txt
│  ├─ scripts/prepare_geo.py    # optimasi GeoJSON mentah -> frontend/public/geo/
│  ├─ tests/test_parser.py      # 16 unit test parser
│  ├─ tests/test_security.py    # 8 unit test keamanan
│  └─ app/
│     ├─ config.py              # pydantic-settings
│     ├─ db.py, models.py       # 5 tabel
│     ├─ magma/client.py        # klien API (aturan teknis diwujudkan di sini)
│     ├─ parse/seismic.py       # parser teks gempa -> seri waktu
│     ├─ ingest/seed.py         # tarik data ke data/seed/
│     ├─ ingest/load.py         # parse + muat ke Postgres
│     ├─ ingest/geo.py          # perkaya kecamatan dengan KRB (my-location)
│     ├─ analysis/series.py     # matriks harian bersama
│     ├─ analysis/analog.py     # DTW analog engine
│     ├─ analysis/impact.py     # impact simulator
│     ├─ analysis/sitrep.py     # template laporan (Jinja2)
│     ├─ main.py                # FastAPI
│     ├─ security.py            # header, rate limit, validasi kode
│     └─ static/index.html      # dashboard cadangan (bila frontend belum dibangun)
├─ frontend/                    # React + Vite
│  ├─ public/geo/               # 12 layer GeoJSON teroptimasi (KRB, admin, OSM)
│  └─ src/
│     ├─ pages/{Landing,Ringkasan,Analog,Dampak,Sitrep,TimeMachine,Laporan}.jsx
│     └─ components/{StackedBarChart,LineChart,MapView,Logo,Icons}.jsx
└─ docs/api-usage.md
```

## Prasyarat

- Docker Desktop (untuk PostGIS)
- Python 3.10+
- Node.js 18+ (untuk membangun UI)
- Port `5433` bebas (Postgres proyek lain memakai 5432)

## Menjalankan

Cara tercepat:

```powershell
cd "C:\Users\dapa\kuliah\Magma api\waskita"
.\run.ps1
```

Lalu buka <http://127.0.0.1:8000>.

`run.ps1` menyalakan database, membangun UI bila `frontend/dist` belum ada, lalu
menjalankan API. Hentikan dengan `Ctrl+C`.

### Manual

```powershell
# 1. Database
docker compose up -d db

# 2. Backend
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# 3. Tarik data MAGMA (login 1x, ±600 request; bisa dilanjutkan bila terputus)
.\.venv\Scripts\python.exe -m app.ingest.seed --only var ven press

# 4. Perkaya kecamatan dengan zona KRB
.\.venv\Scripts\python.exe -m app.ingest.geo

# 5. Parse + muat ke database
.\.venv\Scripts\python.exe -m app.ingest.load --code MER

# 6. Frontend (build produksi; disajikan backend)
cd ..\frontend
npm install
npm run build

# 7. Jalankan API + UI
cd ..
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

Mode pengembangan UI (hot reload) di port 5173:

```powershell
cd frontend
npm run dev
```

Vite mem-proxy `/api` ke `http://127.0.0.1:8000`.

### Tanpa API (mode demo)

Set `OFFLINE_MODE=true` di `.env`. Aplikasi hanya membaca data yang sudah ada di
database, tidak memanggil MAGMA. Berguna saat kredensial berakhir (14 Des 07.00 WIB).

## Halaman aplikasi

| Rute | Modul | Isi |
|---|---|---|
| `/` | Ringkasan | Level aktivitas, gempa 24 jam, grafik kegempaan 14/30/90 hari, rekomendasi resmi, analog teratas |
| `/analog` | Analog Engine | Jendela 7–30 hari, DTW terhadap seluruh riwayat, 3 kejadian termirip, grafik tumpang tindih, garis waktu setelahnya |
| `/dampak` | Impact Simulator | WebGIS Earth Engine di-embed: poligon KRB, WorldPop, kawasan terbangun, pertanian, jalan/sungai, batas admin; ringkasan paparan dari snapshot `/api/exposure` |
| `/sitrep` | Auto-SitRep | Draf laporan deterministik, panel sumber angka bernomor, sunting, setujui, unduh |
| `/timemachine` | Time Machine | Pilih kejadian masa lalu, putar/jeda, kecepatan, grafik kegempaan sudah/belum diputar, kemiripan berjalan + ambang |
| `/laporan` | Arsip | 15/30/60 VAR terakhir, gempa terparsing per laporan, rekomendasi asli |

## Endpoint

| Endpoint | Isi |
|---|---|
| `GET /api/health` | Status layanan + mode offline |
| `GET /api/volcanoes` | Gunung api yang punya data di basis data |
| `GET /api/summary?code=MER` | Level, tanggal berlaku, laporan terakhir, rekomendasi verbatim, gempa 24 jam |
| `GET /api/series?code=MER&days=14` | Seri harian per jenis gempa + penanda `complete` |
| `GET /api/analog?code=MER&window=14&horizon=14` | Analog DTW + kronologi setelahnya + agregat per jenis gempa |
| `GET /api/analog/overlay?code=MER&window=14` | Deret ternormalisasi untuk grafik tumpang tindih |
| `GET /api/impact?code=MER` | Dampak per skenario zona KRB + radius resmi (kompatibilitas) |
| `GET /api/exposure?code=MER` | Snapshot paparan WebGIS GEE: luas KRB, penduduk, terbangun, pertanian |
| `GET /api/reports?code=MER&limit=15&q=&start=&end=&quake_type=` | Arsip VAR + gempa terparsing (cari, filter tanggal/jenis) |
| `GET /api/sitrep?code=MER&impact_step=siaga` | Draf laporan + panel sumber angka |
| `GET /api/timemachine/events?code=MER` | Daftar kejadian masa lalu (klaster puncak gempa) |
| `GET /api/timemachine/replay?code=MER&start=&end=&window=&threshold=` | Putar ulang per hari tanpa kebocoran masa depan |

Setiap respons menyertakan `attribution`: sumber, waktu pembaruan, dan disclaimer.

## Metode analisis

**Analog Engine.** Matriks harian (tanggal × jenis gempa) dinormalisasi z-score per
jenis, lalu jendela kondisi kini dibandingkan dengan semua jendela historis berukuran
sama memakai DTW multivariat (`dtaidistance`). Skor = 100 × (1 − jarak/jarak_terburuk)
sehingga berskala relatif terhadap pencarian itu sendiri, bukan probabilitas.
Kandidat tumpang tindih dibuang agar satu kejadian muncul sekali.

**Impact Simulator.** Halaman `/dampak` menampilkan WebGIS Google Earth Engine
(poligon KRB I/II/III, populasi WorldPop, kawasan terbangun, pertanian, batas
administrasi, jalan/sungai OSM, DEM, Sentinel-2). Angka paparan yang tampil adalah
snapshot bertanggal dari WebGIS (`data/gee_snapshot.json`, disajikan `/api/exposure`),
bukan prediksi korban. Endpoint `/api/impact` (estimasi titik pusat kecamatan) tetap
tersedia untuk kompatibilitas dan pengujian.

**Auto-SitRep.** Template Jinja2 deterministik, bukan model bahasa generatif. Setiap
angka bernomor dan ditautkan ke sumbernya, sehingga tidak ada angka yang "dikarang".

**Time Machine.** Memutar ulang kejadian masa lalu (klaster puncak gempa) seolah
berlangsung langsung. Pada setiap langkah waktu, statistik normalisasi hanya dihitung
dari hari sampai titik itu, dan kandidat historis hanya yang berakhir sebelum jendela
query, sehingga tidak ada kebocoran informasi masa depan. Skor kemiripan memakai DTW
yang sama dengan Analog Engine.

## Kepatuhan yang sudah diterapkan

| Aturan panitia | Implementasi |
|---|---|
| Login maks 1x/jam | Token disimpan di tabel `api_token`; guard `LOGIN_COOLDOWN_MINUTES` |
| Token dipakai ulang | Token diambil dari DB, login hanya bila kosong/kedaluwarsa |
| Dilarang polling < 3 detik | Tidak ada polling otomatis. Ingest manual, refresh default 30 menit (`REFRESH_MINUTES`). Throttle 1,1 dtk hanya untuk mengambil halaman berurutan saat backfill (menjaga batas 60 req/menit), bukan polling ulang endpoint yang sama |
| Batas 60 req/menit | Throttle + tangani `429` dengan `Retry-After`, tanpa loop |
| Cache | Data disimpan di Postgres; API membaca DB, bukan MAGMA langsung |
| Secret tidak di kode | Hanya dari `.env` (gitignored) + `.env.example` |
| Permintaan dari server | Semua panggilan MAGMA di backend; UI hanya ke API internal |
| Atribusi & disclaimer | Field `attribution` di setiap respons + footer UI |
| Status verbatim | `level`/`rekomendasi` disalin apa adanya, tidak diubah |
| Komponen open source | React, Vite, FastAPI, SQLAlchemy, PostGIS, Jinja2, dtaidistance — tanpa layanan proprietary |

## Temuan data penting

1. **Merapi tidak punya VEN** (0 kejadian 2023–2026), sementara Semeru 2.387 dan
   Ibu 2.247 pada 2026. Merapi dominan erupsi efusif, jadi catatan letusan eksplosif
   kosong. Pipeline bersifat multi-gunung (`?code=`), sehingga Semeru dapat dipakai
   untuk demonstrasi linimasa letusan.
2. **5 VAR per hari** (00/06/12/18/24). Laporan `HHMM=2400` bersifat kumulatif 24 jam;
   menjumlahkan semua VAR akan menghitung ganda. Seri harian memakai laporan 2400 dan
   menandai hari berjalan sebagai `complete: false`.
3. **Pagination dalam rusak**: `var/filter` mengembalikan 500 pada halaman tertentu.
   Seed memakai jendela 45 hari dan membelah otomatis sampai 2 hari bila gagal; hanya
   ~4 hari dari 2,8 tahun yang tidak terambil.
4. **Data gempa berupa teks bebas** — tidak ada deret waktu numerik di API.
   `parse/seismic.py` menormalkan 13+ jenis gempa (Hembusan, Guguran, Vulkanik
   Dangkal/Dalam, Tremor, Hybrid/Fase Banyak, APG, dll.).

## Hardening yang diterapkan (M3)

| Lapisan | Perlindungan |
|---|---|
| Header HTTP | CSP, X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Referrer-Policy, Permissions-Policy, Cross-Origin-Opener-Policy, HSTS saat HTTPS |
| Validasi masukan | Kode gunung api divalidasi terhadap daftar yang ada di basis data (404 bila tidak ada, 400 bila format salah); batas days, window, horizon, 	op_k, limit |
| Guard API | Hanya GET/HEAD/OPTIONS pada /api (405 selain itu); body > 1 MB ditolak (413) |
| Rate limit | 120 permintaan/menit per IP pada /api, balas 429 + Retry-After |
| Frontend | Error boundary agar satu komponen gagal tidak memutihkan UI; tanpa dangerouslySetInnerHTML |
| Dependensi | pip-audit 0 temuan, 
pm audit 0 temuan (lihat docs/security/SUMMARY.md) |

Dokumen pendukung:

- docs/architecture.md — komponen, alur data, lapisan keamanan.
- docs/methods-dtw.md — metode Dynamic Time Warping dan Time Machine.
- docs/methods-spatial.md — analisis spasial dan estimasi penduduk.
- docs/testing.md — hasil pengujian fungsional.
- docs/sustainability.md — rencana pasca-kompetisi (mode offline).
- docs/components.md — daftar komponen, versi, sumber, lisensi.
- docs/ai-usage.md — asisten AI yang dipakai dan kegunaannya.
- docs/security/SUMMARY.md — hasil audit dan tindakan perbaikan.
- docs/security/pip-audit.json, docs/security/npm-audit.json — keluaran mentah.

## Langkah berikutnya (M3b)

- Video demo 3 menit (rekam selagi kredensial masih aktif).
- Deploy VPS + Docker + Caddy (HTTPS) untuk demo daring.
