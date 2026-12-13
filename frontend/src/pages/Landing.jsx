import { Link } from "react-router-dom";
import { useVolcano } from "../App.jsx";
import { LEVEL_COLORS, fmtNumber, noticeTime, useApi } from "../api.js";
import Logo from "../components/Logo.jsx";

const MODULES = [
  {
    to: "/analog",
    name: "Analog Engine",
    text: "Membandingkan pola 14 hari terakhir dengan seluruh riwayat gunung yang sama memakai Dynamic Time Warping, lalu menunjukkan apa yang terjadi setelah kejadian termirip.",
  },
  {
    to: "/timemachine",
    name: "Time Machine",
    text: "Memutar ulang kejadian nyata masa lalu seolah berlangsung langsung. Setiap langkah hanya memakai data sampai waktu simulasi, tanpa kebocoran masa depan.",
  },
  {
    to: "/dampak",
    name: "Impact Simulator",
    text: "Peta paparan interaktif dari WebGIS Earth Engine: poligon KRB, sebaran penduduk, permukiman, dan jaringan infrastruktur, dengan ringkasan paparan bertanggal.",
  },
  {
    to: "/sitrep",
    name: "Auto-SitRep",
    text: "Draf laporan situasi dan imbauan dengan setiap angka tertelusur ke sumbernya. Wajib ditinjau petugas sebelum disebarkan.",
  },
];

function completenessPct(notice) {
  if (!notice || notice.length < 12) return null;
  const hh = Number(notice.slice(8, 10));
  const mm = Number(notice.slice(10, 12));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
  return Math.round((Math.min(24, hh + mm / 60) / 24) * 100);
}

export default function Landing() {
  const { code } = useVolcano();
  const summary = useApi(`/api/summary?code=${code}`);
  const analog = useApi(`/api/analog?code=${code}&window=14`);

  const s = summary.data;
  const level = s?.volcano?.level;
  const top = analog.data?.matches?.[0];
  const pct = completenessPct(s?.seismic_last_24h?.noticenumber);

  const kpis = [
    {
      label: "Tingkat aktivitas",
      value: s?.volcano?.level_label || "-",
      meta: s?.volcano?.since_date ? "sesuai MAGMA" : "memuat",
    },
    {
      label: "Gempa 24 jam",
      value: fmtNumber(s?.seismic_last_24h?.total),
      meta: `laporan ${noticeTime(s?.seismic_last_24h?.noticenumber)}`,
    },
    {
      label: "Kelengkapan data",
      value: pct === null ? "-" : `${pct}%`,
      meta: "cakupan 24 jam",
    },
    {
      label: "Analog teratas",
      value: top ? `${top.similarity}%` : "-",
      meta: "kemiripan pola",
    },
  ];

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>Belajar dari letusan masa lalu untuk menyelamatkan hari ini.</h1>
          <p className="hero-lead">
            WASKITA membuat riwayat gunung api dapat diingat oleh sistem. Petugas
            melihat kejadian masa lalu yang polanya paling mirip kondisi hari ini,
            menghitung dampaknya, lalu menyiapkan laporan dalam hitungan menit.
          </p>
          <div className="cta-row">
            <Link className="btn primary" to="/ringkasan">
              Buka dashboard
            </Link>
            <a className="btn ghost" href="#modul">
              Jelajahi modul
            </a>
          </div>
          <p className="hero-note">
            Alat bantu analisis, bukan alat prediksi letusan. Keputusan status dan
            evakuasi tetap pada ahli Badan Geologi.
          </p>
        </div>

        <aside className="hero-panel" aria-label="Kondisi terkini">
          <div className="hero-panel-head">
            <span className="small">Kondisi terkini</span>
            <span className="small">{s?.volcano?.name || code}</span>
          </div>
          {summary.loading && <div className="skeleton">Memuat kondisi...</div>}
          {summary.error && <div className="small">{summary.error}</div>}
          {s && (
            <>
              <div className="hero-level">
                <span className="dot" style={{ background: LEVEL_COLORS[level] || "#ccc" }} />
                <span className="level-name">{s?.volcano?.level_label || "-"}</span>
              </div>
              <dl className="kv">
                <dt>Gempa 24 jam</dt>
                <dd>{fmtNumber(s?.seismic_last_24h?.total)} kejadian</dd>
                <dt>Analog teratas</dt>
                <dd>{top ? `${top.similarity}% kemiripan` : analog.loading ? "menghitung" : "-"}</dd>
                <dt>Sumber</dt>
                <dd>{s?.attribution?.source}</dd>
              </dl>
            </>
          )}
        </aside>
      </section>

      <section className="kpi-strip" aria-label="Indikator utama">
        {kpis.map((item) => (
          <div className="kpi" key={item.label}>
            <span className="stat-label">{item.label}</span>
            <b>{item.value}</b>
            <span className="stat-meta">{item.meta}</span>
          </div>
        ))}
      </section>

      <section id="modul" className="modules" aria-label="Empat modul WASKITA">
        <h2 className="modules-title">Empat modul dari satu sumber data</h2>
        <div className="module-list">
          {MODULES.map((item) => (
            <Link key={item.to} to={item.to} className="module-row">
              <span className="module-name">{item.name}</span>
              <span className="module-text">{item.text}</span>
              <span className="module-go">Buka</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="landing-foot">
        <div>
          <Logo size={30} tagline="Pendukung keputusan gunung api" />
        </div>
        <p className="small">
          Data bersumber dari MAGMA Indonesia (PVMBG). Aplikasi ini bukan kanal
          peringatan resmi PVMBG. Selalu ikuti informasi resmi Badan Geologi.
        </p>
      </section>
    </div>
  );
}
