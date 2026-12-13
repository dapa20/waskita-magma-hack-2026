import { Link } from "react-router-dom";
import { useVolcano } from "../App.jsx";
import { LEVEL_COLORS, fmtNumber, noticeTime, useApi } from "../api.js";
import Logo from "../components/Logo.jsx";
import {
  IconAlert,
  IconAnalog,
  IconClock,
  IconMap,
  IconPulse,
  IconReport,
  IconShieldCheck,
  IconSpark,
} from "../components/Icons.jsx";

const MODULES = [
  {
    to: "/analog",
    name: "Analog Engine",
    tag: "DTW Historis",
    tone: "info",
    icon: IconAnalog,
    text: "Membandingkan pola 14 hari terakhir dengan seluruh riwayat gunung yang sama memakai Dynamic Time Warping, lalu menunjukkan apa yang terjadi setelah kejadian termirip.",
  },
  {
    to: "/timemachine",
    name: "Time Machine",
    tag: "Simulasi Replay",
    tone: "warn",
    icon: IconClock,
    text: "Memutar ulang kejadian nyata masa lalu seolah berlangsung langsung. Setiap langkah hanya memakai data sampai waktu simulasi, tanpa kebocoran masa depan.",
  },
  {
    to: "/dampak",
    name: "Impact Simulator",
    tag: "WebGIS KRB",
    tone: "danger",
    icon: IconMap,
    text: "Peta paparan interaktif dari WebGIS Earth Engine: poligon KRB, sebaran penduduk, permukiman, dan jaringan infrastruktur, dengan ringkasan paparan bertanggal.",
  },
  {
    to: "/sitrep",
    name: "Auto-SitRep",
    tag: "Draf Laporan",
    tone: "ok",
    icon: IconReport,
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
      tone: level >= 3 ? "danger" : level === 2 ? "warn" : "ok",
      icon: IconAlert,
      pct: Math.min(100, Math.max(15, ((Number(level) || 1) / 4) * 100)),
    },
    {
      label: "Gempa 24 jam",
      value: fmtNumber(s?.seismic_last_24h?.total),
      meta: `laporan ${noticeTime(s?.seismic_last_24h?.noticenumber)}`,
      tone: "warn",
      icon: IconPulse,
      pct: s?.seismic_last_24h?.total ? 72 : 0,
    },
    {
      label: "Kelengkapan data",
      value: pct === null ? "-" : `${pct}%`,
      meta: "cakupan 24 jam",
      tone: pct !== null && pct < 100 ? "warn" : "ok",
      icon: IconShieldCheck,
      pct: pct ?? 0,
    },
    {
      label: "Analog teratas",
      value: top ? `${top.similarity}%` : "-",
      meta: "kemiripan pola",
      tone: "info",
      icon: IconSpark,
      pct: top ? top.similarity : 0,
    },
  ];

  return (
    <div className="landing">
      <section className="hero hero-card">
        <div className="hero-copy">
          <span className="hero-pill">
            <span className="hero-pill-dot" />
            MAGMA Open API v2 · PVMBG
          </span>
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
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div className="kpi" key={item.label}>
              <div className="stat-head">
                <span className="stat-label">{item.label}</span>
                <span className={`stat-icon-circle ${item.tone}`}>
                  <Icon />
                </span>
              </div>
              <b className="mono">{item.value}</b>
              <div className="stat-meter" aria-hidden="true">
                <div
                  className="stat-meter-fill"
                  style={{
                    width: `${item.pct}%`,
                    background:
                      item.tone === "danger"
                        ? "var(--l4)"
                        : item.tone === "warn"
                        ? "var(--l3)"
                        : item.tone === "ok"
                        ? "var(--l1)"
                        : "var(--teal)",
                  }}
                />
              </div>
              <span className="stat-meta">{item.meta}</span>
            </div>
          );
        })}
      </section>

      <section id="modul" className="modules" aria-label="Empat modul WASKITA">
        <div className="modules-head">
          <h2 className="modules-title">Empat modul dari satu sumber data</h2>
          <span className="small">Pilih modul analisis untuk memulai</span>
        </div>
        <div className="module-grid">
          {MODULES.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.to} to={item.to} className="module-card">
                <div className="module-card-top">
                  <span className={`stat-icon-circle ${item.tone}`}>
                    <Icon />
                  </span>
                  <span className="stat-badge">{item.tag}</span>
                </div>
                <span className="module-name">{item.name}</span>
                <span className="module-text">{item.text}</span>
                <span className="module-go">Buka modul →</span>
              </Link>
            );
          })}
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
