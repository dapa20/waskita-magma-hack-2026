# Hasil Backtesting Analog Engine

Tanggal: 12 Desember 2026. Data: Merapi, 1.073 hari (2024-01-01 s/d 2026-12-11).

## Pertanyaan

Apakah skor kemiripan punya daya beda? Yaitu, apakah hari dengan skor tinggi lebih
sering diikuti puncak kegempaan dibanding hari dengan skor rendah?

## Metode

Skrip: `backend/scripts/backtest_analog.py`.

- Ambang puncak = persentil 90 total gempa harian (246 kejadian/hari).
- Titik uji: tiap 30 hari, jendela 14 hari, horizon 14 hari.
- Skor kemiripan dihitung hanya dari data sampai titik uji (tanpa kebocoran masa depan).
- Label: ada/tidak hari di atas ambang dalam 14 hari setelah titik uji.

Jalankan:

```powershell
cd backend
.\.venv\Scripts\python.exe -m scripts.backtest_analog --code MER
```

## Hasil

| Metrik | Nilai |
|---|---|
| Jumlah sampel | 35 |
| Ambang puncak (persentil 90) | 246 kejadian/hari |
| Median skor | 75.3 |
| Hit rate dasar (semua sampel) | 28.6% |
| Hit rate skor tinggi (>= median) | 38.9% (n=18) |
| Hit rate skor rendah (< median) | 17.6% (n=17) |

## Tafsiran

Kelompok skor tinggi diikuti puncak kegempaan 38.9% dari waktu, dibanding 17.6%
pada kelompok skor rendah. Ada pemisahan, tetapi sampel kecil (35) dan hasil ini
bukan probabilitas letusan. Skor tetap menunjukkan kesamaan pola, bukan prediksi.

## Keterbatasan

- Satu gunung api, satu parameter (total gempa harian).
- Sampel kecil karena langkah 30 hari.
- Ambang puncak ditentukan dari data yang sama; validasi silang lebih ketat
  (mis. ambang dari periode latih) disarankan untuk pengembangan lanjutan.
