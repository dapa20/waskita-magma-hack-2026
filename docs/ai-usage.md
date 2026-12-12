# Penggunaan Asisten Kecerdasan Artifisial

Sesuai Ketentuan Teknis dan Keamanan bagian 9, setiap tim wajib mencantumkan
asisten AI yang digunakan beserta kegunaannya.

## Asisten yang digunakan

| Asisten | Digunakan untuk |
|---|---|
| Asisten AI berbasis model bahasa (agen pengkodean) | Menyusun kerangka kode, menulis dan merapikan modul backend/frontend, menyusun unit test, serta membantu dokumentasi |

Agen pengkodean dilengkapi skill khusus: panduan desain antarmuka, aturan anti-slop
untuk mencegah tampilan generik, panduan debugging sistematis, dan kontrol browser
untuk verifikasi UI. Skill ini memandu proses, bukan menggantikan peninjauan tim.

## Rincian penggunaan

1. **Penulisan kode awal.** Kerangka klien API, model basis data, parser teks
   gempa, modul analisis (DTW, dampak, laporan, Time Machine), dan komponen UI React
   disusun dengan bantuan asisten AI, lalu ditinjau dan disesuaikan oleh tim.
2. **Unit test.** Sampel teks gempa diambil dari respons nyata API MAGMA, lalu
   test ditulis untuk memverifikasi parser. Semua test dijalankan dan lulus.
3. **Dokumentasi.** README dan dokumen arsitektur, metode, komponen, keamanan,
   pengujian, serta keberlanjutan disusun dengan bantuan asisten AI.
4. **Verifikasi UI.** Tampilan dan perilaku halaman diperiksa di browser (desktop
   dan seluler, mode terang dan gelap) sebelum dinyatakan selesai.

## Yang TIDAK dihasilkan asisten AI

- **Data.** Seluruh angka berasal dari API MAGMA (VAR, level aktivitas, VEN) dan
  endpoint publik `my-location`. Tidak ada data yang dikarang.
- **Isi laporan Auto-SitRep.** Laporan disusun oleh template Jinja2 deterministik
  (`backend/app/analysis/sitrep.py`), bukan oleh model bahasa generatif. Ini
  keputusan desain agar setiap angka pada laporan dijamin cocok dengan sumber
  (Ketentuan Teknis 8.2).
- **Status dan rekomendasi.** Selalu dikutip apa adanya dari MAGMA, tidak
  diringkas ulang atau ditafsirkan oleh AI.

## Tanggung jawab tim

Tim bertanggung jawab penuh atas seluruh kode yang diserahkan, termasuk bagian
yang dihasilkan dengan bantuan AI, baik dari sisi kebenaran, keamanan, maupun
kepatuhan lisensi. Setiap bagian kode dapat dijelaskan pada sesi presentasi:

- `backend/app/magma/client.py` — token cache, guard login 1x/jam, throttle, 429.
- `backend/app/parse/seismic.py` — regex parser teks gempa.
- `backend/app/analysis/analog.py` — z-score + DTW, skor relatif.
- `backend/app/analysis/timemachine.py` — replay tanpa kebocoran masa depan.
- `backend/app/analysis/impact.py` — zona KRB via `my-location`.
- `backend/app/analysis/sitrep.py` — template laporan deterministik.
- `backend/app/security.py` — header keamanan, rate limit, validasi kode.
- `frontend/src/` — React + SVG chart/peta tanpa dependensi chart eksternal.

## Kepatuhan lisensi

Seluruh pustaka pihak ketiga tercatat beserta lisensinya di
`docs/components.md`. Tidak ada kode milik pihak lain yang disalin tanpa lisensi.
