# Metode Analisis Spasial dan Estimasi Penduduk

## Ruang lingkup rilis ini

Impact Simulator pada rilis ini bersifat **skematik**, bukan WebGIS penuh. Tujuannya
menunjukkan hubungan antara zona rawan bencana (KRB), jarak kecamatan ke puncak, dan
perkiraan penduduk. Analisis spasial lanjutan (poligon KRB, batas desa, fasilitas,
jalur evakuasi) dicatat sebagai backlog di `progres.md` bagian 4.

## Zona KRB

Zona rawan bencana berasal dari endpoint publik MAGMA `my-location`, bukan tafsiran
ulang status gunung api. Untuk setiap pusat kecamatan, koordinatnya diuji
(point-in-polygon) dan kelas KRB (1-3) diambil apa adanya. Skrip
`backend/app/ingest/geo.py` melakukan pengayaan ini sekali dan menyimpannya di
`data/kecamatan_merapi.json`.

## Skenario dampak

| Skenario | Ambang KRB | Arti |
|---|---|---|
| Waspada | KRB >= 1 | Kecamatan yang pusatnya di KRB I ke atas |
| Siaga | KRB >= 2 | Kecamatan yang pusatnya di KRB II ke atas |
| Awas | KRB >= 3 | Kecamatan yang pusatnya di KRB III |

Skenario ini adalah simulasi, **bukan** status resmi gunung api. Status resmi tetap
mengikuti MAGMA/PVMBG.

## Estimasi penduduk

Penduduk dijumlahkan dari kecamatan yang dianggap terdampak. Batas kejujuran yang
dijaga:

- Uji memakai **pusat kecamatan**, bukan irisan luas wilayah.
- Jumlah penduduk kecamatan **tidak sama** dengan penduduk di dalam zona bahaya.
- Angka penduduk masih perkiraan prototipe dan ditandai `verified: false` sampai
  data BPS masuk.

Karena itu UI selalu menampilkan catatan bahwa angka bersifat perkiraan.

## Radius rekomendasi

Radius (mis. 7 km) diambil dari teks rekomendasi resmi terbaru. Radius ini **tidak**
berarti zona bahaya seragam ke segala arah; ia hanya acuan jarak. Peta menampilkan
radius sebagai cincin, bukan sebagai wilayah terdampak.

## Rencana pengembangan (backlog)

- WebGIS interaktif (MapLibre/Leaflet) dengan basemap.
- Poligon KRB I/II/III, batas kecamatan dan desa.
- Jaringan jalan dan sungai (OpenStreetMap).
- Fasilitas kesehatan, sekolah, titik pengungsian bersumber valid.
- Estimasi penduduk proporsional menurut irisan luas.
- Ekspor hasil analisis spasial.
- Sumber, tahun, dan metode kependudukan yang terperinci (BPS).
