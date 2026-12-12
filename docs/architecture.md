# Arsitektur Sistem WASKITA

Dokumen ini menjelaskan komponen, alur data, dan lapisan keamanan aplikasi.

## Gambaran komponen

```
        ┌───────────────────────────────────────────────┐
        │  MAGMA Open API v2 (PVMBG)                     │
        │  login stakeholder, var/filter, ven/filter,    │
        │  press-release, volcano/list, status-date,     │
        │  geohazard-dashboard/rektek, my-location       │
        └───────────────┬───────────────────────────────┘
                        │ (hanya dari server, throttle + token cache)
                        ▼
   ┌────────────────────────────────────────────────────────┐
   │ Backend FastAPI (backend/app)                          │
   │  ingest/seed.py  -> tarik data mentah ke data/seed/    │
   │  ingest/load.py  -> parse + muat ke Postgres           │
   │  magma/client.py -> login 1x/jam, throttle, retry      │
   │  analysis/*      -> seri, analog (DTW), impact, sitrep │
   │  main.py         -> API internal + sajikan UI dist     │
   │  security.py     -> header, rate limit, validasi       │
   └───────────────┬───────────────────────────┬───────────┘
                   │                           │
                   ▼                           ▼
        ┌────────────────────┐      ┌───────────────────────┐
        │ PostgreSQL+PostGIS │      │ frontend/dist (React) │
        │ api_token,         │      │ disajikan backend     │
        │ raw_response,      │      │ sebagai berkas statis │
        │ volcano_report,    │      └───────────────────────┘
        │ seismic_series,    │
        │ activity_level     │
        └────────────────────┘
```

## Alur data

1. **Pengambilan (sekali/manual).** `python -m app.ingest.seed` login sekali,
   menarik VAR/VEN/press-release ke `data/seed/` dalam jendela tanggal 45 hari.
   Respons mentah juga dicatat ke tabel `raw_response` untuk audit.
2. **Pemuatan.** `python -m app.ingest.load` mem-parse teks gempa menjadi baris
   `seismic_series` dan mengisi `volcano_report` serta `activity_level`.
3. **Analisis (saat request).** Endpoint internal membaca database, bukan MAGMA:
   - `series.py` membangun matriks harian (tanggal x jenis gempa),
   - `analog.py` menjalankan DTW,
   - `impact.py` menghitung dampak per zona KRB,
   - `sitrep.py` menyusun draf laporan deterministik,
   - `timemachine.py` memutar ulang kejadian tanpa kebocoran masa depan.
4. **Penyajian.** `main.py` menyajikan JSON API dan berkas UI hasil build.

## Lapisan keamanan

| Lapisan | Berkas | Fungsi |
|---|---|---|
| Kredensial | `config.py` | Dibaca dari environment; tidak ada secret di kode |
| Token | `magma/client.py` | Cache token di DB, login maksimal 1x/jam |
| Throttle | `magma/client.py` | Jeda antar request, hormati `Retry-After` |
| Header HTTP | `security.py` | CSP, nosniff, frame, referrer, HSTS saat HTTPS |
| Rate limit | `security.py` | 120 permintaan/menit per IP pada `/api` |
| Guard API | `security.py` | Hanya GET/HEAD/OPTIONS, body dibatasi |
| Validasi | `security.py`, `main.py` | Kode gunung api, tanggal, panjang query |

## Keputusan desain

- **Baca dari database, bukan MAGMA per request.** Menjaga batas 60 req/menit dan
  membuat UI cepat serta tetap jalan tanpa internet.
- **Backend menyajikan UI.** Satu origin, tanpa CORS runtime, deploy lebih sederhana
  (Caddy hanya meneruskan ke `backend:8000`).
- **SitRep deterministik.** Bukan model bahasa, agar setiap angka tertelusur.
- **Time Machine tanpa endpoint MAGMA baru.** Memutar ulang data yang sudah ada.
