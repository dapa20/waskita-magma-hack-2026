# Pemanfaatan API MAGMA

Semua permintaan dilakukan dari backend (`backend/app/magma/client.py`).
Frontend tidak pernah memegang kredensial maupun token.

## Endpoint yang dipakai

| Endpoint | Auth | Fungsi |
|---|---|---|
| `POST /api/login/stakeholder?app_id&secret_key` | — | Ambil bearer token |
| `GET /api/v2/volcano/list` | Bearer | Daftar gunung api + koordinat + zona waktu |
| `GET /api/v2/volcano/list/status-date` | Bearer | Level aktivitas + tanggal berlaku |
| `GET /api/v2/volcano/var/filter?code&start_date&end_date&page` | Bearer | Riwayat laporan aktivitas (VAR) |
| `GET /api/v2/volcano/ven/filter?code&start_date&end_date&page` | Bearer | Riwayat kejadian letusan (VEN) |
| `GET /api/v2/press-release?volcode&limit` | Bearer | Laporan khusus |
| `GET /api/v2/geohazard-dashboard/rektek` | Bearer | Rekomendasi teknis terbaru |
| `GET /api/public/geohazard/my-location?lat&lng` | **Tidak perlu** | Cek KRB untuk satu titik (M2) |

## Batas yang dihormati

- **Login**: 1 permintaan per jam per kredensial. Token disimpan di `api_token`
  dan dipakai ulang sampai `expired_at`. Tidak ada login per request.
- **Rate limit**: 60 req/menit, 5.000 req/hari. Throttle 1,1 detik antar request
  (≈55 req/menit). Pada `429`, tunggu sesuai header `Retry-After`, lalu ulang
  sekali (bukan loop).
- **Cache**: seluruh respons disimpan di Postgres (`raw_response` untuk audit,
  `volcano_report`/`seismic_series` untuk konsumsi aplikasi). API internal membaca
  DB, bukan MAGMA.
- **Error server**: `5xx`/gangguan jaringan diulang maksimal 3 kali dengan backoff
  (2s, 4s) — bukan polling.
- **Pagination**: `var/filter` dapat menghasilkan 500 pada halaman dalam. Backfill
  memakai jendela tanggal 45 hari dan membelah otomatis bila gagal.

## Endpoint internal (Time Machine)
Modul Time Machine **tidak memanggil endpoint MAGMA baru**. Ia memutar ulang data
VAR yang sudah tersimpan di basis data:

- `GET /api/timemachine/events?code=` mendaftar kejadian (klaster puncak gempa).
- `GET /api/timemachine/replay?code=&start=&end=&window=&threshold=` memutar ulang
  per hari, hanya memakai data sampai waktu simulasi.

Karena membaca dari `volcano_report` dan `seismic_series` lokal, modul ini tidak
menambah beban rate limit API MAGMA sama sekali.


## Endpoint internal (paparan spasial)

- GET /api/exposure?code= menyajikan snapshot angka paparan dari
  data/gee_snapshot.json (luas KRB, penduduk WorldPop, kawasan terbangun,
  pertanian) beserta tanggal dan URL sumber.
- Peta paparan di /dampak adalah iframe WebGIS Google Earth Engine. Aplikasi
  tidak memanggil API GEE dari backend; hanya menampilkan peta dan snapshot.
- CSP membatasi rame-src ke https://*.earthengine.app.

## Penyimpanan kredensial

- `MAGMA_APP_ID` dan `MAGMA_SECRET_KEY` hanya dibaca dari environment variable
  (`.env`, gitignored). `.env.example` disertakan tanpa nilai.
- Token disimpan di database server, tidak pernah dikirim ke klien.
- Bila kredensial/token bocor: laporkan ke panitia melalui kanal resmi (wajib,
  sesuai Ketentuan Teknis bagian 2.7).

## Atribusi

Setiap keluaran data kebencanaan menyertakan:

```
"source": "MAGMA Indonesia, PVMBG",
"data_updated_at": "<ISO 8601>",
"disclaimer": "Aplikasi ini bukan kanal peringatan resmi PVMBG. ..."
```
