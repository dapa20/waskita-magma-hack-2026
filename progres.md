# Progres & Rencana Tindak Lanjut — WASKITA

Dokumen kerja untuk menindaklanjuti masukan dosen penguji (8 bagian).
Bagian 4 (Impact Simulator) ditunda atas permintaan — dicatat sebagai backlog.

Tanggal dibuat: 12 Desember 2026
Basis kode: commit `7b38b5a` (Time Machine selesai)
Deadline MAGMA API Hack 2026: 14 Desember 2026

## Cara pakai dokumen ini

1. Pilih item dari **Urutan Eksekusi (Fase)** di bagian bawah.
2. Kerjakan per item kecil. Satu item = satu perubahan terverifikasi.
3. Ubah status di tabel backlog dan di detail bagian terkait.
4. Jangan tandai `[x]` sebelum lolos Definition of Done.

## Legenda status

| Tanda | Arti |
|---|---|
| `[ ]` | Belum dikerjakan |
| `[~]` | Sedang dikerjakan |
| `[x]` | Selesai & terverifikasi |
| `[!]` | Ditunda |

## Prioritas

| Kode | Arti |
|---|---|
| P0 | Wajib untuk demo / menutup temuan kritis |
| P1 | Nilai tambah kuat, dikerjakan bila P0 beres |
| P2 | Lanjutan, bila waktu tersisa |

## Skill yang dipakai per jenis tugas

| Tugas | Skill | Kegunaan |
|---|---|---|
| Rapikan UI/komponen/landing | `frontend-design` | Arah visual, tipografi, tata letak tidak generik |
| Teks UI, label, disclaimer | `antislop` | Cegah copy AI-slop, istilah konsisten |
| Perbaikan bug / data salah | `systematic-debugging` | Cari root cause sebelum patch |
| Verifikasi UI di browser | `browser-harness` | Cek render nyata, dark mode, mobile |
| Dokumen ini & docs/ | `no-ai-slop` | Tulisan jelas, tidak berlebihan |
| Komunikasi sesi | `caveman` | Ringkas saat eksekusi |

---

## Papan Backlog

| ID | Bagian | Tugas | Prio | Status |
|---|---|---|---|---|
| U1 | UI/UX | Logo & identitas visual WASKITA | P0 | [x] |
| U2 | UI/UX | Landing page di `/`, dashboard pindah `/ringkasan` | P0 | [x] |
| U3 | UI/UX | Kurangi ruang kosong berlebih | P1 | [x] |
| U4 | UI/UX | Perbesar font grafik | P0 | [x] |
| U5 | UI/UX | Tooltip/glosarium istilah teknis | P1 | [x] |
| U6 | UI/UX | Standarkan loading/error/empty state | P0 | [x] |
| U7 | UI/UX | Responsivitas mobile + nav | P0 | [x] |
| D1 | Dashboard | Judul "Gempa 24 jam" dinamis saat belum lengkap | P0 | [x] |
| D2 | Dashboard | Perbandingan periode kegempaan | P1 | [x] |
| D3 | Dashboard | Indikator kelengkapan data (%) | P1 | [x] |
| D4 | Dashboard | Grafik distribusi jenis gempa | P1 | [x] |
| D5 | Dashboard | Peta lokasi gunung api | P1 | [x] |
| D6 | Dashboard | Penanda data kedaluwarsa otomatis | P0 | [x] |
| A1 | Analog | Dasar indikator keyakinan | P1 | [x] |
| A2 | Analog | Penjelasan rumus kemiripan DTW | P1 | [x] |
| A3 | Analog | Backtesting / validasi algoritma | P2 | [x] |
| A4 | Analog | Legenda + sumbu grafik tumpang tindih | P0 | [x] |
| A5 | Analog | Perbandingan per jenis gempa | P2 | [x] |
| A6 | Analog | Penjelasan data kosong/tidak lengkap | P1 | [x] |
| A7 | Analog | Panel keterbatasan DTW | P1 | [x] |
| A8 | Analog | Timeline setelah kejadian lebih informatif | P1 | [x] |
| A9 | Analog | Penjelasan anti kemiripan semu | P1 | [x] |
| S1 | SitRep | Unduh PDF | P0 | [x] |
| S2 | SitRep | Ekspor Word + salin | P1 | [x] |
| S3 | SitRep | Persetujuan petugas (nama+instansi+waktu) | P0 | [x] |
| S4 | SitRep | Riwayat laporan | P2 | [x] |
| S5 | SitRep | Identitas petugas/instansi di laporan | P0 | [x] |
| S6 | SitRep | Pisahkan "skenario" dari status resmi | P0 | [x] |
| S7 | SitRep | Ganti klaim "dijamin benar" | P0 | [x] |
| S8 | SitRep | Caveat angka penduduk ikut Impact | P1 | [x] |
| L1 | Laporan | Pencarian laporan | P1 | [x] |
| L2 | Laporan | Filter rentang tanggal | P1 | [x] |
| L3 | Laporan | Filter jenis gempa | P2 | [x] |
| L4 | Laporan | Ekspor CSV | P1 | [x] |
| L5 | Laporan | Tautan ke laporan sumber MAGMA | P1 | [x] |
| L6 | Laporan | Audit urutan 00:00/24:00 & double count | P0 | [x] |
| K1 | Keamanan | Verifikasi secret/token hanya backend | P0 | [x] |
| K2 | Keamanan | Verifikasi cache DB berjalan | P0 | [x] |
| K3 | Keamanan | Verifikasi login 1x/jam | P0 | [x] |
| K4 | Keamanan | Verifikasi polling >=3 dtk & throttle | P0 | [x] |
| K5 | Keamanan | Cek kelengkapan .env.example | P0 | [x] |
| K6 | Keamanan | Audit ulang dependensi | P0 | [x] |
| K7 | Keamanan | Validasi input parameter baru | P0 | [x] |
| K8 | Keamanan | HTTPS via Caddy saat demo daring | P1 | [x] |
| K9 | Keamanan | Kredensial tak di riwayat Git | P0 | [x] |
| K10 | Keamanan | Verifikasi timeout/rate-limit/koneksi | P1 | [x] |
| X1 | Dokumen | docs/architecture.md | P0 | [x] |
| X2 | Dokumen | docs/methods-dtw.md | P1 | [x] |
| X3 | Dokumen | docs/methods-spatial.md | P1 | [x] |
| X4 | Dokumen | Update docs/api-usage.md | P0 | [x] |
| X5 | Dokumen | Update docs/components.md | P0 | [x] |
| X6 | Dokumen | Update docs/ai-usage.md | P1 | [x] |
| X7 | Dokumen | Update README (instalasi + Time Machine) | P0 | [x] |
| X8 | Dokumen | docs/testing.md | P1 | [x] |
| X9 | Dokumen | docs/sustainability.md | P0 | [x] |
| X10 | Dokumen | Video demo | P1 | [ ] |

---

## 1. Tampilan UI/UX

### U1 — Logo & identitas visual `[x]` P0
**Kondisi sekarang:** belum ada komponen logo. Topbar hanya teks "WASKITA" (`frontend/src/App.jsx`). Belum ada favicon khusus.
**Langkah:**
- Buat `frontend/src/components/Logo.jsx`: mark SVG (siluet gunung + asap, memakai `--navy`/`--fire`) + wordmark "WASKITA" + tagline.
- Pasang di topbar, footer, dan landing.
- Tambah favicon di `frontend/index.html` (SVG inline atau `public/favicon.svg`).
- Pertahankan kontras di dark mode.
**File:** `components/Logo.jsx`, `App.jsx`, `index.html`, `theme.css`.
**Verifikasi:** logo tampil terang/gelap, tidak pecah di ukuran kecil, build lolos.

### U2 — Landing page di `/`, dashboard ke `/ringkasan` `[x]` P0
**Kondisi sekarang:** `/` = Ringkasan. Tidak ada landing.
**Langkah:**
- Buat `frontend/src/pages/Landing.jsx`: tujuan aplikasi, 4 modul (Analog, Impact, Auto-SitRep, Time Machine), keunggulan, disclaimer "bukan alat prediksi", CTA "Buka Dashboard".
- Pindahkan Ringkasan ke rute `/ringkasan`.
- `App.jsx`: NAV dashboard tetap; landing tanpa NAV dashboard (header minimal) atau NAV tetap dengan logo ke `/`.
- Redirect `*` dan akses langsung ke `/ringkasan` tetap jalan.
**File:** `pages/Landing.jsx`, `App.jsx`, `theme.css`.
**Verifikasi:** `/` landing, `/ringkasan` dashboard, semua NAV bekerja, SPA fallback backend tetap 200.

### U3 — Kurangi ruang kosong `[x]` P1
**Langkah:** audit tiap halaman; sesuaikan `max-width`, `gap`, tinggi kartu. Hindari kartu kosong besar.
**File:** `theme.css`, halaman terkait.

### U4 — Perbesar font grafik `[x]` P0
**Kondisi sekarang:** `StackedBarChart` font 10–10.5, `LineChart` 10, `MapView` 9.5.
**Langkah:** naikkan label sumbu ke >=12, tooltip lebih besar, pastikan tetap muat di mobile.
**File:** `components/StackedBarChart.jsx`, `LineChart.jsx`, `MapView.jsx`.

### U5 — Tooltip/glosarium istilah `[x]` P1
**Langkah:** buat `frontend/src/glossary.js` (VAR, VONA, KRB, DTW, z-score, noticenumber, level I–IV, Puncak) + komponen `Term.jsx` (ikon kecil + tooltip). Pasang pada istilah di halaman.
**File:** `glossary.js`, `components/Term.jsx`, halaman terkait.

### U6 — Loading/error/empty state standar `[x]` P0
**Kondisi sekarang:** pola loading/error berbeda-beda; sebagian memakai `.skeleton`, sebagian `.loading-bar`.
**Langkah:** buat `components/State.jsx` (`<Loading/>`, `<ErrorState/>`, `<Empty/>`), pakai di semua halaman termasuk TimeMachine.
**File:** `components/State.jsx`, semua `pages/*.jsx`.

### U7 — Responsivitas mobile `[x]` P0
**Kondisi sekarang:** belum diuji; NAV horizontal bisa berdesakan.
**Langkah:** breakpoint di `theme.css`; nav jadi menu ringkas/hamburger di < 720px; tabel bisa scroll horizontal; uji tiap halaman.
**File:** `theme.css`, `App.jsx`.
**Verifikasi:** `browser-harness` viewport mobile untuk semua rute.

---

## 2. Dashboard Ringkasan

### D1 — Judul "Gempa 24 jam" dinamis `[x]` P0
**Kondisi sekarang:** label statis di `pages/Ringkasan.jsx`. `complete` sudah tersedia dari API.
**Langkah:** bila `complete=false`, tampilkan "Gempa s.d. HH:MM (belum 24 jam)" memakai `noticeTime`. Bila lengkap, "Gempa 24 jam".
**File:** `pages/Ringkasan.jsx`.

### D2 — Perbandingan periode `[x]` P1
**Langkah:** hitung total hari ini vs kemarin vs rata-rata 7 hari dari `/api/series`; tampilkan delta % dengan panah warna.
**File:** `pages/Ringkasan.jsx`.

### D3 — Indikator kelengkapan (%) `[x]` P1
**Langkah:** turunkan persen kelengkapan dari jam `noticenumber` (HHMM / 2400 = 100%); tampilkan badge %. Bila perlu, tambah field di `/api/summary`.
**File:** `pages/Ringkasan.jsx`, `backend/app/main.py` (opsional).

### D4 — Distribusi jenis gempa `[x]` P1
**Langkah:** grafik donut/bar horizontal dari `by_type` 24 jam terakhir.
**File:** `components/` (komponen baru), `pages/Ringkasan.jsx`.

### D5 — Peta lokasi gunung api `[x]` P1
**Langkah:** tampilkan `MapView` mini di dashboard (summit + kecamatan).
**File:** `pages/Ringkasan.jsx`, `components/MapView.jsx`.

### D6 — Penanda kedaluwarsa otomatis `[x]` P0
**Langkah:** dari `attribution.data_updated_at`, hitung umur data. Badge: hijau (<6 jam), kuning (6–24 jam), merah (>24 jam) + teks "Data terakhir X jam lalu".
**File:** `pages/Ringkasan.jsx`, `api.js` (util umur data).

---

## 3. Analog Engine

### A1 — Dasar indikator keyakinan `[x]` P1
**Langkah:** tampilkan `sample_size`, jumlah kandidat, dan ambang heuristik (>=400 hari = "sedang/tinggi") di UI agar dasar terlihat.
**File:** `pages/Analog.jsx`, `backend/app/analysis/analog.py` (tambah info bila perlu).

### A2 — Penjelasan rumus kemiripan `[x]` P1
**Langkah:** panel "Metode" berisi rumus `skor = 100 x (1 - d_best / d_worst)` + catatan bukan probabilitas.
**File:** `pages/Analog.jsx`.

### A3 — Backtesting `[x]` P2
**Langkah:** skrip `backend/scripts/backtest_analog.py`: hit-rate kemiripan terhadap kejadian nyata; simpan ringkasan ke `docs/`.
**File:** skrip baru, `docs/`.

### A4 — Legenda + sumbu grafik `[x]` P0
**Kondisi sekarang:** `LineChart` tanpa legenda dan tanpa label sumbu.
**Langkah:** tambah legenda (Kini vs analog), label sumbu X (tanggal) dan Y (z-score).
**File:** `components/LineChart.jsx`, `pages/Analog.jsx`.

### A5 — Perbandingan per jenis gempa `[x]` P2
**Langkah:** tampilkan matriks query vs analog per jenis gempa.
**File:** `pages/Analog.jsx`, `backend/app/main.py`.

### A6 — Penjelasan data kosong `[x]` P1
**Langkah:** catatan bahwa hari tanpa laporan dilewati (bukan nol) — rujuk `analysis/series.py`.
**File:** `pages/Analog.jsx`.

### A7 — Keterbatasan DTW `[x]` P1
**Langkah:** panel singkat: sensitif normalisasi, butuh riwayat panjang, bukan prediksi.
**File:** `pages/Analog.jsx`.

### A8 — Timeline lebih informatif `[x]` P1
**Langkah:** visual garis waktu kejadian (level + puncak) memakai data yang sudah ada.
**File:** `pages/Analog.jsx`.

### A9 — Anti kemiripan semu `[x]` P1
**Langkah:** jelaskan z-score, non-overlap, `exclude_last`.
**File:** `pages/Analog.jsx`.

---

## 4. Impact Simulator (WebGIS Earth Engine)

Dikerjakan dengan mengintegrasikan WebGIS Google Earth Engine (repo
`users/icanaj1111/WASKITA`, app `sonorous-crane-479714-s5.projects.earthengine.app`).
Peta skematik lama diganti peta paparan nyata.

### I1 — Embed WebGIS interaktif `[x]` P0
Iframe GEE di `/dampak`, lazy load, tombol muat ulang dan buka layar penuh,
fallback tautan bila iframe gagal.

### I2 — CSP izinkan frame GEE `[x]` P0
`frame-src https://*.earthengine.app` di `security.py` (domain tunggal).

### I3 — Poligon KRB + batas admin + jalan/sungai `[x]` P0
Tersedia di WebGIS: KRB I/II/III, desa/kecamatan/kabupaten, sungai HydroSHEDS,
jalan & POI OSM.

### I4 — Populasi/permukiman/pertanian dalam zona `[x]` P0
WorldPop 100m (2020), ESA WorldCover 2021, pertanian 2021, dihitung
`reduceRegion` di dalam poligon KRB (bukan titik pusat kecamatan).

### I5 — Ringkasan paparan bersumber `[x]` P0
`data/gee_snapshot.json` + `GET /api/exposure`: luas KRB 249,38 km², penduduk
212.549 jiwa, terbangun 1.644,44 ha, pertanian 1.258,25 ha, bertanggal.

### I6 — Caveat radius & skenario `[x]` P0
Banner: estimasi paparan historis, radius geometris bukan zona bahaya resmi.

### I7 — Ekspor hasil spasial `[x]` P1
Skrip GEE menyediakan ekspor KRB GeoJSON, statistik CSV, DEM GeoTIFF,
Sentinel-2, dan populasi dalam KRB.

### I8 — Label peta bertumpuk `[x]` P1
Label/titik dikelola di dalam WebGIS; aplikasi tidak lagi menggambar titik
kecamatan bertumpuk.

Catatan: angka paparan adalah snapshot bertanggal dari WebGIS, diperbarui dengan
mengganti `data/gee_snapshot.json`. WebGIS butuh internet; saat offline metrik
snapshot tetap tampil dan peta menampilkan tautan fallback.

---

## 5. Auto-SitRep

### S1 — Unduh PDF `[x]` P0
**Kondisi sekarang:** hanya unduh `.txt` (`pages/Sitrep.jsx`).
**Langkah:** cetak via `window.print()` + CSS `@media print`, atau jsPDF. Tombol "Unduh PDF".
**File:** `pages/Sitrep.jsx`, `theme.css` (print styles).

### S2 — Ekspor Word + salin `[x]` P1
**Langkah:** ekspor `.doc` (HTML blob) + tombol salin ke clipboard.
**File:** `pages/Sitrep.jsx`.

### S3 — Persetujuan petugas `[x]` P0
**Langkah:** form nama petugas + instansi + konfirmasi; tombol "Setujui" nonaktif sampai terisi; catat timestamp. (Saat ini "Setujui" hanya state lokal tanpa identitas.)
**File:** `pages/Sitrep.jsx`.

### S4 — Riwayat laporan `[x]` P2
**Langkah:** simpan draf yang disetujui (localStorage atau tabel DB), tampilkan daftar.
**File:** `pages/Sitrep.jsx`, `backend/` (opsional).

### S5 — Identitas petugas di laporan `[x]` P0
**Langkah:** cetak nama+instansi+waktu di header/footer laporan.
**File:** `pages/Sitrep.jsx`, `backend/app/analysis/sitrep.py` (opsional).

### S6 — Pisahkan "skenario" dari status resmi `[x]` P0
**Langkah:** label "Skenario dampak (bukan status resmi gunung api)" pada pemilih Waspada/Siaga/Awas.
**File:** `pages/Sitrep.jsx`.

### S7 — Ganti klaim "dijamin benar" `[x]` P0
**Kondisi sekarang:** teks halaman menyebut angka "dijamin berasal dari data sumber".
**Langkah:** ganti ke "setiap angka tertelusur ke sumber dan wajib ditinjau petugas".
**File:** `pages/Sitrep.jsx`.

### S8 — Caveat angka penduduk `[x]` P1
**Langkah:** catatan angka penduduk mengikuti keterbatasan Impact (perkiraan, belum BPS).
**File:** `pages/Sitrep.jsx`.

---

## 6. Laporan aktivitas (VAR)

### L1 — Pencarian `[x]` P1
**Langkah:** input `q`; filter noticenumber/tanggal/teks. Perlu dukungan backend `/api/reports?q=`.
**File:** `pages/Laporan.jsx`, `backend/app/main.py`.

### L2 — Filter rentang tanggal `[x]` P1
**Langkah:** `start`/`end` di `/api/reports`.
**File:** `pages/Laporan.jsx`, `backend/app/main.py`.

### L3 — Filter jenis gempa `[x]` P2
**Langkah:** `quake_type` filter.
**File:** `pages/Laporan.jsx`, `backend/app/main.py`.

### L4 — Ekspor CSV `[x]` P1
**Langkah:** tombol ekspor CSV dari data terfilter.
**File:** `pages/Laporan.jsx`.

### L5 — Tautan ke sumber MAGMA `[x]` P1
**Langkah:** konfirmasi pola URL laporan dari dokumentasi, lalu tautan per laporan.
**File:** `pages/Laporan.jsx`.

### L6 — Audit 00:00/24:00 & double count `[x]` P0
**Kondisi sekarang:** `_pick_daily_reports` sudah memilih `2400` lebih dulu.
**Langkah:** tambah test regresi: satu laporan per hari, tidak dobel; urutan konsisten.
**File:** `backend/tests/`, `backend/app/analysis/series.py`.

---

## 7. Keamanan & Backend

### K1 — Secret/token hanya backend `[x]` P0
**Verifikasi:** grep frontend untuk `MAGMA_`/`secret`/`token` = 0; kredensial hanya di `.env` (gitignored).

### K2 — Cache DB `[x]` P0
**Verifikasi:** API internal membaca Postgres (`volcano_report`/`seismic_series`), bukan MAGMA per request.

### K3 — Login 1x/jam `[x]` P0
**Verifikasi:** `magma/client.py` cek `login_cooldown_minutes`; test.

### K4 — Polling >=3 dtk `[x]` P0
**Verifikasi:** `request_interval_seconds` (1.1 dtk antar request, tanpa polling berulang); dokumentasikan.

### K5 — .env.example `[x]` P0
**Kondisi sekarang:** ada. Cek kelengkapan semua variabel.

### K6 — Audit dependensi `[x]` P0
**Kondisi sekarang:** ada di `docs/security/` (0 kerentanan). Jalankan ulang, perbarui tanggal.

### K7 — Validasi input baru `[x]` P0
**Langkah:** validasi `q`/`start`/`end`/`quake_type` (panjang, format tanggal, pola) seperti pola `resolve_volcano_code`.
**File:** `backend/app/main.py`, `backend/app/security.py`.

### K8 — HTTPS saat demo `[x]` P1
**Verifikasi:** Caddy otomatis TLS; profil `deploy` di `docker-compose.yml`.

### K9 — Kredensial tak di riwayat Git `[x]` P0
**Bukti:** `git log --all` untuk `.env` dan pola secret = kosong (sudah dicek).

### K10 — Timeout/rate-limit/koneksi `[x]` P1
**Verifikasi:** `httpx` timeout 30s/connect 10s, retry 5xx 3x, hormati `Retry-After`; tambah test.

---

## 8. Dokumentasi & Keberlanjutan

### X1 — docs/architecture.md `[x]` P0
Isi: diagram komponen, alur data (seed -> DB -> API -> UI), lapisan keamanan.

### X2 — docs/methods-dtw.md `[x]` P1
Isi: DTW multivariat, z-score, rumus skor, anti kebocoran (Time Machine).

### X3 — docs/methods-spatial.md `[x]` P1
Isi: KRB my-location, estimasi penduduk, keterbatasan (rujuk backlog bagian 4).

### X4 — Update docs/api-usage.md `[x]` P0
Tambah endpoint Time Machine + catatan.

### X5 — Update docs/components.md `[x]` P0
Perbarui versi & lisensi ke kondisi terkini.

### X6 — Update docs/ai-usage.md `[x]` P1
Catat penggunaan agen pengkodean & skill.

### X7 — Update README `[x]` P0
Instalasi terbaru, modul Time Machine, rute baru.

### X8 — docs/testing.md `[x]` P1
Hasil uji fungsional: pytest, build, uji endpoint, uji UI.

### X9 — docs/sustainability.md `[x]` P0
Rencana pasca-API kompetisi: mode offline (seed), perluasan gunung api, sumber data pengganti.

### X10 — Video demo `[ ]` P1
Skenario: landing -> dashboard -> Analog -> Time Machine -> SitRep -> Laporan.

---

## Urutan Eksekusi (Fase)

### Fase 0 — Quick-win P0
D1, D6, A4, S6, S7, L6; verifikasi K1–K6, K9; X4, X5, X7.
Target: temuan kritis tertutup tanpa refactor besar.

### Fase 1 — UI/UX + Dashboard
U1, U2 (landing `/` + dashboard `/ringkasan`), U4, U6, U7, D2, D3, D4, D5.

### Fase 2 — SitRep + Laporan
S1, S3, S5, L1, L2, L4, L5 (+ backend param & validasi K7).

### Fase 3 — Analog penjelasan
A1, A2, A6, A7, A8, A9.

### Fase 4 — Dokumentasi
X1, X2, X3, X6, X8, X9, X10; K8, K10.

### Fase 5 — WebGIS Impact
I1–I8: embed WebGIS Earth Engine di `/dampak`, CSP `frame-src`, snapshot paparan
(`/api/exposure`), caveat radius, restyle palet seluruh aplikasi.

---

## Definition of Done (per item)

Sebuah item boleh `[x]` hanya jika:
1. Perubahan diterapkan via tool edit/write (bukan Get-Content/Set-Content PowerShell).
2. `pytest` di `backend/` lulus (baseline 50 test; tambah test bila menyentuh logika).
3. `npm run build` di `frontend/` lulus tanpa error.
4. Endpoint terkait mengembalikan status benar (200/404 sesuai).
5. UI dicek via `browser-harness` (desktop + mobile + dark mode) bila menyentuh tampilan.
6. Tidak mengubah modul stabil (`analysis/sitrep.py`, `analysis/analog.py`) tanpa bug nyata.
7. Status diperbarui di tabel backlog dan detail bagian.

## Log Perubahan

| Tanggal | Item | Catatan |
|---|---|---|
| 12 Des 2026 | — | Dokumen dibuat dari masukan dosen (8 bagian) |
| 12 Des 2026 | D1 | Judul gempa dinamis: "Gempa s.d. HH:MM" saat `complete=false` |
| 12 Des 2026 | D6 | Badge umur data (fresh/aging/stale) dari `data_updated_at` |
| 12 Des 2026 | A4 | LineChart: legenda warna + sumbu X (hari) dan Y (z-score) |
| 12 Des 2026 | S6 | Label "Skenario dampak, bukan status resmi" di Auto-SitRep |
| 12 Des 2026 | S7 | Klaim "dijamin benar" diganti "tertelusur ke sumber + wajib ditinjau" |
| 12 Des 2026 | L6 | Test regresi `test_series.py`: 12:00/24:00 tidak dihitung ganda |
| 12 Des 2026 | K1-K6 | Verifikasi: kredensial hanya backend, cache DB, login 1x/jam, tanpa polling, `.env.example` lengkap, audit 0 kerentanan |
| 12 Des 2026 | X4 | `docs/api-usage.md`: endpoint internal Time Machine |
| 12 Des 2026 | X5 | `docs/components.md`: tanggal audit diperbarui |
| 12 Des 2026 | X7 | `README.md`: modul Time Machine, rute, endpoint, metode |
| 12 Des 2026 | U1 | `Logo.jsx` (siluet gunung + asap) di topbar, footer, landing; favicon SVG |
| 12 Des 2026 | U2 | Landing di `/` (hero + kondisi nyata + 4 modul), dashboard pindah `/ringkasan` |
| 12 Des 2026 | U4 | Font grafik dinaikkan (StackedBarChart, LineChart, MapView) |
| 12 Des 2026 | U6 | `State.jsx` (Loading/ErrorState/Empty) dipakai semua halaman |
| 12 Des 2026 | U7 | CSS mobile: nav scroll, tabel dalam kartu scroll, uji 390px tanpa overflow |
| 12 Des 2026 | D2 | Perbandingan hari lengkap terakhir vs sebelumnya + rata-rata 7 hari |
| 12 Des 2026 | D3 | Badge kelengkapan data (%) dari jam noticenumber |
| 12 Des 2026 | D4 | Bar proporsi per jenis gempa di tabel distribusi |
| 12 Des 2026 | D5 | Peta lokasi gunung api + jangkauan kecamatan di dashboard |
| 12 Des 2026 | S1 | Unduh PDF (print view berisi identitas, status, sumber angka) |
| 12 Des 2026 | S3 | Persetujuan butuh nama petugas + instansi + timestamp |
| 12 Des 2026 | S5 | Identitas penyusun tercetak di laporan PDF |
| 12 Des 2026 | S8 | Caveat angka penduduk Impact di banner SitRep |
| 12 Des 2026 | L1 | Pencarian laporan (q, debounce) |
| 12 Des 2026 | L2 | Filter rentang tanggal (start/end) |
| 12 Des 2026 | L4 | Ekspor CSV laporan terfilter |
| 12 Des 2026 | L5 | Tautan sumber MAGMA + salin nomor laporan |
| 12 Des 2026 | K7 | Validasi q (panjang), start/end (format + urutan) + test |
| 12 Des 2026 | — | Polish visual: gradient halus, radius 16, hover lift, focus ring, reduced-motion |
| 12 Des 2026 | A1 | Dasar keyakinan ditampilkan (sample_size + ambang 40 hari) |
| 12 Des 2026 | A2 | Panel metode: rumus skor 100 x (1 - d_best/d_worst) |
| 12 Des 2026 | A6 | Panel penjelasan hari tanpa laporan dilewati (bukan nol) |
| 12 Des 2026 | A7 | Panel keterbatasan DTW |
| 12 Des 2026 | A8 | Timeline visual awal/puncak/akhir kejadian |
| 12 Des 2026 | A9 | Panel anti kemiripan semu (z-score, non-overlap, exclude_last) |
| 12 Des 2026 | X1 | `docs/architecture.md` (komponen, alur data, keamanan) |
| 12 Des 2026 | X2 | `docs/methods-dtw.md` (DTW + anti kebocoran) |
| 12 Des 2026 | X3 | `docs/methods-spatial.md` (KRB, estimasi penduduk, backlog) |
| 12 Des 2026 | X6 | `docs/ai-usage.md` diperbarui (skill + Time Machine + verifikasi UI) |
| 12 Des 2026 | X8 | `docs/testing.md` (45 test + uji endpoint + uji UI) |
| 12 Des 2026 | X9 | `docs/sustainability.md` (mode offline, perluasan, serah terima) |
| 12 Des 2026 | K8 | Caddy profil deploy, TLS otomatis, target `backend:8000` |
| 12 Des 2026 | K10 | `test_client.py`: cooldown, throttle, parsing waktu, offline |
| 12 Des 2026 | U3 | Rapatkan spacing (page padding, gap landing) |
| 12 Des 2026 | U5 | Glosarium + komponen `Term` (DTW, z-score, KRB, VAR) |
| 12 Des 2026 | A3 | `scripts/backtest_analog.py` + `docs/backtest-result.md` (38.9% vs 17.6%) |
| 12 Des 2026 | A5 | Tabel perbandingan per jenis gempa (kini vs analog vs selisih) |
| 12 Des 2026 | S2 | Ekspor Word (.doc) + salin teks |
| 12 Des 2026 | S4 | Riwayat laporan disetujui (localStorage, muat/hapus) |
| 12 Des 2026 | L3 | Filter jenis gempa di Laporan (backend + UI) |
| 13 Des 2026 | I1–I8 | WebGIS Earth Engine di `/dampak` (embed, CSP, snapshot `/api/exposure`, caveat, ekspor, label) |
| 13 Des 2026 | — | Restyle palet seluruh aplikasi (Dribbble: olive/sage/merah, light + dark) |
| 13 Des 2026 | W1 | App shell baru: rail ikon + appbar + content grid 12 kolom, light-only, hapus toggle tema |
| 13 Des 2026 | W2 | Ringkasan ditata ulang (4 stat card, grid asimetris, peta ringkas); Landing hero + strip KPI |
| 13 Des 2026 | W3 | /dampak: peta full-bleed 560px, legenda KRB mengapung, layar penuh, layer collapsible |
