# Metode Dynamic Time Warping (Analog Engine)

## Tujuan

Menemukan jendela historis yang pola kegempaannya paling mirip dengan kondisi
terkini pada gunung api yang sama. Hasilnya kesamaan pola, bukan probabilitas
letusan.

## Langkah

1. **Deret waktu.** Matriks harian: baris = tanggal, kolom = jenis gempa (hasil
   parsing teks VAR). Hari tanpa laporan dilewati, bukan diisi nol.
2. **Normalisasi z-score per jenis gempa** memakai statistik seluruh riwayat:
   `z = (x - mean) / std`. Ini mencegah jenis berangka besar (mis. Guguran)
   mendominasi perhitungan.
3. **Jendela.** Ambil jendela kondisi kini (mis. 14 hari). Geser jendela berukuran
   sama sepanjang riwayat untuk membentuk kandidat.
4. **Jarak DTW multivariat.** `dtaidistance.dtw_ndim.distance_fast` mengukur jarak
   dua deret, toleran terhadap pergeseran waktu dan perbedaan kecepatan pola.
5. **Skor kemiripan relatif:**
   `skor = 100 x (1 - jarak_terbaik / jarak_terburuk)`.
   100% berarti pola paling mirip di antara kandidat pada pencarian itu.
6. **Deduplikasi.** Kandidat yang tumpang tindih dibuang agar satu kejadian muncul
   sekali. Hari terakhir dikecualikan (`exclude_last`) agar tidak mencocokkan data
   dengan dirinya sendiri.

## Pencegahan kemiripan semu

- Normalisasi mencegah dominasi satu jenis gempa.
- DTW toleran pergeseran, sehingga tidak menghukum pola serupa yang bergeser hari.
- Non-overlap mencegah satu kejadian muncul berulang.
- `exclude_last` mencegah kebocoran data kini ke dirinya sendiri.

## Keterbatasan

- Bergantung pada panjang dan kualitas riwayat. Riwayat pendek membuat analog
  kurang andal dan ditandai keyakinan rendah.
- DTW hanya membaca bentuk pola, bukan makna fisik parameter.
- Bukan alat prediksi. Keputusan status dan evakuasi tetap pada ahli Badan Geologi.

## Time Machine

Modul Time Machine memakai jarak DTW yang sama, tetapi pada setiap langkah waktu
`T`:

- statistik normalisasi hanya dihitung dari hari sampai `T`, dan
- kandidat historis hanya yang berakhir sebelum awal jendela query.

Dengan begitu tidak ada kebocoran informasi masa depan. Unit test
`tests/test_timemachine.py` membuktikan hasil langkah tidak berubah ketika data
setelah `T` diubah.

## Validasi

Backtesting ringan ada di `backend/scripts/backtest_analog.py` dengan hasil di
`docs/backtest-result.md`. Ringkas: pada data Merapi, hari dengan skor tinggi
diikuti puncak kegempaan 38.9% dibanding 17.6% pada skor rendah. Ini bukti awal
daya beda, bukan probabilitas letusan.
