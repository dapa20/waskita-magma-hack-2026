/**
 * Glosarium istilah teknis kegunungapian dan analisis.
 * Dipakai komponen <Term> agar pengguna non-teknis dapat penjelasan singkat.
 */
export const GLOSSARY = {
  VAR: "Volcano Activity Report: laporan aktivitas gunung api per periode dari MAGMA/PVMBG.",
  VONA: "Volcano Observatory Notice for Aviation: notifikasi abu vulkanik untuk penerbangan.",
  KRB: "Kawasan Rawan Bencana: zona bahaya gunung api (KRB I sering terlanda, KRB III paling dekat).",
  DTW: "Dynamic Time Warping: ukuran kemiripan dua deret waktu yang toleran pergeseran dan beda kecepatan pola.",
  "z-score": "Nilai yang menyatakan jarak sebuah angka dari rata-rata dalam satuan simpangan baku.",
  noticenumber: "Nomor laporan MAGMA berformat YYYYMMDDHHMM; HHMM 2400 berarti laporan 24 jam.",
  "24 jam": "Laporan kumulatif satu hari penuh (HHMM 2400), bukan laporan periodik 6 jam.",
  "skor kemiripan": "Persentase kesamaan pola data, bukan peluang terjadinya letusan.",
  Puncak: "Hari dengan jumlah gempa harian tertinggi di dalam jendela kejadian.",
};

export default GLOSSARY;
