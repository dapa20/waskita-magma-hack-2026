# Metode Analisis Spasial dan Paparan Penduduk

Impact Simulator memakai **WebGIS Google Earth Engine** yang di-embed di halaman
`/dampak`. Peta skematik lama (titik pusat kecamatan) sudah diganti peta paparan
nyata berbasis poligon KRB.

## Sumber WebGIS

- App: `https://sonorous-crane-479714-s5.projects.earthengine.app/view/waskita`
- Repo kode: `users/icanaj1111/WASKITA` (Google Earth Engine Code Editor)
- Skrip aktif: "1 (copy)", sekitar 1.147 baris, 43 bagian.

## Aset spasial (Earth Engine Assets)

| Aset | Isi |
|---|---|
| `KRB_I_Merapi`, `KRB_II_Merapi`, `KRB_III_Merapi` | Poligon kawasan rawan bencana |
| `Merapi_Desa`, `Merapi_Kecamatan`, `Merapi_Kabupaten` | Batas administrasi |
| `Merapi_Bangunan`, `Merapi_POI`, `Merapi_Sungai`, `Merapi_Jalan` | Bangunan, titik penting, sungai, jalan |

## Pengolahan di WebGIS

1. **ROI** buffer 25 km dari puncak (110.446, -7.540).
2. **Validasi & tumpang tindih KRB.** Luas tiap KRB dihitung, lalu irisan
   KRB I/II/III diperiksa. Zona eksklusif dibentuk dengan prioritas III > II > I,
   sehingga statistik tidak menghitung ganda.
3. **Populasi terpapar.** `WorldPop/GP/100m/pop` (Indonesia, 2020) dijumlahkan di
   dalam poligon KRB memakai `reduceRegion` (sum, proyeksi dan skala asli WorldPop,
   `maxPixels 1e10`, `tileScale 4`).
4. **Kawasan terbangun.** ESA WorldCover 2021 kelas 50 dikali luas piksel, dijumlah
   di dalam KRB.
5. **Lahan pertanian.** Lahan pertanian 2021 dijumlah di dalam KRB.
6. **Infrastruktur & administrasi.** Paparan bangunan, jalan, sungai, POI, dan
   wilayah administrasi dihitung per zona. Catatan di skrip: hitungan per zona
   tidak aditif.
7. **Simulasi radius.** Slider 1-25 km menampilkan radius geometris dan menghitung
   estimasi penduduk di dalamnya. Ini acuan jarak, bukan zona bahaya resmi.
8. **Ekspor.** KRB GeoJSON, statistik CSV, DEM GeoTIFF, Sentinel-2, populasi dalam
   KRB, lewat menu Tasks Earth Engine.

## Angka paparan di aplikasi

Angka yang tampil di aplikasi adalah **snapshot bertanggal** dari WebGIS, disimpan
di `data/gee_snapshot.json` dan disajikan lewat `GET /api/exposure`.

| Metrik | Nilai snapshot | Sumber |
|---|---|---|
| Luas KRB | 249,38 km² | Poligon KRB |
| Penduduk dalam KRB | 212.549 jiwa | WorldPop 100m 2020 |
| Kawasan terbangun | 1.644,44 ha | ESA WorldCover 2021 |
| Lahan pertanian | 1.258,25 ha | Lahan pertanian 2021 |

Untuk memperbarui: jalankan ulang WebGIS, lalu ganti nilai dan `as_of` di
`data/gee_snapshot.json`. Tidak perlu mengubah kode.

## Batas kejujuran

- Angka adalah **estimasi paparan historis**, bukan prediksi korban.
- Radius pada peta adalah acuan geometris, bukan zona bahaya resmi seragam.
- WebGIS butuh internet. Saat offline, metrik snapshot tetap tampil dan peta
  menampilkan tautan fallback.
- Keputusan status dan evakuasi tetap pada ahli Badan Geologi.

## Perbandingan dengan rilis sebelumnya

Rilis awal memakai titik pusat 22 kecamatan dari `data/kecamatan_merapi.json`
(perkiraan, `verified: false`). Angka itu tidak lagi dipakai sebagai acuan paparan;
paparan kini dihitung dari irisan poligon KRB di WebGIS. Endpoint `/api/impact`
tetap tersedia untuk kompatibilitas dan pengujian, tetapi UI tidak lagi
menampilkannya.
