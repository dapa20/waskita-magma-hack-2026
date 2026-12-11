# Hasil Pemindaian Kerentanan Dependensi

Disyaratkan Ketentuan Teknis dan Keamanan bagian 7.2: setiap tim wajib melampirkan
hasil pemindaian kerentanan dependensi.

Tanggal pemindaian: 11 Desember 2026.

## Ringkasan

| Ekosistem | Alat | Paket diperiksa | Kerentanan |
|---|---|---|---|
| Backend (Python) | `pip-audit` | 45 | **0** |
| Frontend (Node) | `npm audit` | seluruh pohon dependensi | **0** |

Status: **bersih**.

## Perintah yang dipakai

```powershell
# Backend: audit requirements.txt memakai venv tooling terpisah
python -m pip_audit -r backend/requirements.txt --format=json > docs/security/pip-audit.json

# Frontend
cd frontend
npm audit --json > ../docs/security/npm-audit.json
```

`pip-audit` sengaja dijalankan dari venv terpisah (`.venv-audit`) agar alat audit
tidak menambah dependensi ke lingkungan runtime aplikasi.

## Berkas hasil

- `pip-audit.json` — keluaran lengkap `pip-audit` (format JSON).
- `npm-audit.json` — keluaran lengkap `npm audit` (format JSON).

## Tindakan yang sudah dilakukan

Temuan awal (sebelum perbaikan) dan penanganannya:

| Paket | Versi awal | Kerentanan | Tindakan |
|---|---|---|---|
| starlette | 0.41.3 | 7 advisory (Host header, Range DoS, StaticFiles SSRF di Windows, form DoS) | Upgrade FastAPI 0.115.6 → 0.162.5 (Starlette 1.7.0) |
| jinja2 | 3.1.5 | PYSEC-2026-1471 (sandbox `\|attr` escape) | Upgrade → 3.1.6 |
| python-dotenv | 1.0.1 | PYSEC-2026-2270 (symlink overwrite) | Upgrade → 1.2.2 |
| pytest | 8.3.4 | PYSEC-2026-1845 (direktori /tmp) | Upgrade → 9.0.3 |
| setuptools | 65.5.0 | 5 advisory | Upgrade → 84.1.0 |
| filelock | 4.1.0 | 44 advisory | Dihapus dari runtime; alat audit dipindah ke venv terpisah |
| vite | 5.4.8 | esbuild dev-server advisory | Upgrade → 8.4.2 |
| react-router-dom | 6.26.2 | 2 high advisory | Upgrade → 7.18.7 |

## Catatan relevansi

- Kerentanan Starlette pada `StaticFiles`/`FileResponse` (Range DoS, SSRF UNC di
  Windows) relevan karena aplikasi menyajikan UI statis; karena itu Starlette
  dinaikkan ke 1.7.0 yang sudah ditambal.
- `filelock` sebelumnya hanya masuk sebagai dependensi alat audit (`cachecontrol`),
  bukan runtime. Setelah dipindah ke venv terpisah, paket ini tidak lagi ada di
  lingkungan aplikasi.
- Audit dijalankan ulang setelah semua pembaruan dan menghasilkan 0 temuan.

## Cara mengulang audit

```powershell
# Backend
py -3.10 -m venv .venv-audit
.\.venv-audit\Scripts\python.exe -m pip install pip-audit
.\.venv-audit\Scripts\python.exe -m pip_audit -r backend\requirements.txt

# Frontend
cd frontend
npm audit
```
