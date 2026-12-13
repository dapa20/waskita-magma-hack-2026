# Daftar Komponen Perangkat Lunak dan Lisensi

Disusun sesuai Ketentuan Teknis dan Keamanan MAGMA API Hackathon 2026 bagian 10.7
(nama, versi, sumber, jenis lisensi). Seluruh komponen **runtime dan aplikasi**
berbasis open source. Tidak ada layanan proprietary yang dipakai untuk menjalankan
aplikasi.

Tanggal audit: 12 Desember 2026 (versi ditinjau ulang; tidak ada perubahan
dependensi sejak audit 11 Desember 2026).

## Backend (Python)

| Komponen | Versi | Sumber | Lisensi |
|---|---|---|---|
| Python (runtime) | 3.10 / 3.12 | https://www.python.org | PSF-2.0 |
| FastAPI | 0.162.5 | https://github.com/fastapi/fastapi | MIT |
| Starlette | 1.7.0 | https://github.com/encode/starlette | BSD-3-Clause |
| Uvicorn | 0.34.0 | https://github.com/encode/uvicorn | BSD-3-Clause |
| SQLAlchemy | 2.0.36 | https://github.com/sqlalchemy/sqlalchemy | MIT |
| psycopg (3) | 3.2.3 | https://github.com/psycopg/psycopg | LGPL-3.0 |
| psycopg-binary | 3.2.3 | https://github.com/psycopg/psycopg | LGPL-3.0 |
| HTTPX | 0.28.1 | https://github.com/encode/httpx | BSD-3-Clause |
| APScheduler | 3.11.0 | https://github.com/agronholm/apscheduler | MIT |
| Pydantic | 2.14.4 | https://github.com/pydantic/pydantic | MIT |
| pydantic-settings | 2.7.0 | https://github.com/pydantic/pydantic-settings | MIT |
| python-dotenv | 1.2.2 | https://github.com/theskumar/python-dotenv | BSD-3-Clause |
| pandas | 2.2.3 | https://github.com/pandas-dev/pandas | BSD-3-Clause |
| NumPy | 2.2.6 | https://github.com/numpy/numpy | BSD-3-Clause |
| dtaidistance | 2.3.12 | https://github.com/wannesm/dtaidistance | Apache-2.0 |
| Jinja2 | 3.1.6 | https://github.com/pallets/jinja | BSD-3-Clause |
| pytest (pengembangan) | 9.0.3 | https://github.com/pytest-dev/pytest | MIT |

Catatan lisensi psycopg: LGPL-3.0. Dipakai sebagai pustaka penghubung database
tanpa modifikasi, diimpor sebagai dependensi terpisah, sehingga sesuai syarat
LGPL dan aplikasi tetap dapat dipelihara PVMBG.

## Basis data

| Komponen | Versi | Sumber | Lisensi |
|---|---|---|---|
| PostgreSQL | 16 | https://www.postgresql.org | PostgreSQL License (mirip BSD/MIT) |
| PostGIS | 3.4 | https://postgis.net | GPL-2.0 |

Catatan: PostGIS berlisensi GPL-2.0 dan berjalan sebagai layanan basis data
terpisah (bukan ditautkan ke kode aplikasi), sehingga tidak mewajibkan aplikasi
berlisensi GPL. Jika PVMBG memerlukan distribusi ulang yang lebih longgar,
aplikasi tetap berjalan tanpa PostGIS (fitur spasial belum dipakai pada rilis ini).

## Frontend (JavaScript)

| Komponen | Versi | Sumber | Lisensi |
|---|---|---|---|
| React | 18.3.1 | https://github.com/facebook/react | MIT |
| React DOM | 18.3.1 | https://github.com/facebook/react | MIT |
| React Router DOM | 7.18.7 | https://github.com/remix-run/react-router | MIT |
| Vite (build tool) | 8.4.2 | https://github.com/vitejs/vite | MIT |
| @vitejs/plugin-react (build tool) | 6.3.1 | https://github.com/vitejs/vite-plugin-react | MIT |
| Rollup (via Vite) | — | https://github.com/rollup/rollup | MIT |
| esbuild (via Vite) | — | https://github.com/evanw/esbuild | MIT |

Alat build (Vite, plugin, Rollup, esbuild) adalah perangkat pengembangan sesuai
Ketentuan Teknis 10.3, bukan komponen runtime aplikasi. Hasil build adalah berkas
statis HTML/CSS/JS tanpa dependensi runtime eksternal.

## Aset dan tipografi

| Aset | Sumber | Lisensi |
|---|---|---|
| Font Inter | https://fonts.google.com/specimen/Inter (rsms/inter) | SIL Open Font License 1.1 |
| Ikon | Digambar sendiri (SVG inline), tanpa pustaka ikon pihak ketiga | — |

Font Inter dimuat dari Google Fonts. Bila diperlukan sepenuhnya luring, berkas
`.woff2` dapat di-host sendiri (OFL 1.1 mengizinkan redistribusi).

## Data dan layanan eksternal

| Sumber | Penggunaan | Ketentuan |
|---|---|---|
| MAGMA Open API v2 (PVMBG) | Seluruh data kebencanaan | Sesuai Ketentuan Teknis; kredensial tim; atribusi wajib |
| `my-location` (MAGMA, publik) | Zona KRB per titik koordinat | Endpoint publik, tanpa token |
| Google Earth Engine WebGIS | Peta paparan KRB, populasi, permukaan | App publik, di-embed via iframe; non-komersial sesuai ketentuan GEE |
| WorldPop 100m (2020) | Populasi dalam KRB | Data terbuka (CC BY 4.0), diakses lewat GEE |
| ESA WorldCover 2021 | Kawasan terbangun, tutupan lahan | Data terbuka (CC BY 4.0), diakses lewat GEE |
| OpenStreetMap | Jalan, sungai, POI, batas | ODbL, diakses lewat GEE |
| Data kecamatan/penduduk | Kompatibilitas `/api/impact` | Perkiraan prototipe, `verified: false`; UI tidak lagi memakai sebagai acuan |

Catatan Earth Engine: WebGIS dijalankan di platform Google Earth Engine. Aplikasi
hanya menampilkan iframe dan menyimpan snapshot angka paparan di
`data/gee_snapshot.json`. Tidak ada data MAGMA atau kredensial yang dikirim ke GEE.

## Yang sengaja tidak dipakai

- Model bahasa proprietary (mis. API Claude/GPT) sebagai komponen runtime.
- Penyedia peta proprietary berbayar (Google Maps Platform, Mapbox) sebagai runtime.
- Layanan notifikasi proprietary.
- Layanan hosting yang menjadi bagian tak terpisahkan aplikasi (hosting hanya
  infrastruktur deploy, dapat diganti kapan saja).

## Hasil audit kerentanan

Lihat `docs/security/`:

- `pip-audit.json` — hasil `pip-audit` untuk `backend/requirements.txt`
- `npm-audit.json` — hasil `npm audit` untuk `frontend/`
- `SUMMARY.md` — ringkasan dan tindakan

Ringkasan terakhir: **0 kerentanan diketahui** pada dependensi backend maupun
frontend setelah pembaruan versi.
