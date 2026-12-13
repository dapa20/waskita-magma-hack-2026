import { Link } from "react-router-dom";
import { useVolcano } from "../App.jsx";
import { LEVEL_COLORS, fmtNumber, useApi } from "../api.js";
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

export default function Landing() {
  const { code } = useVolcano();
  const summary = useApi(`/api/summary?code=${code}`);
  const analog = useApi(`/api/analog?code=${code}&window=14`);

  const s = summary.data;
  const level = s?.volcano?.level;
  const top = analog.data?.matches?.[0];

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>
            Belajar dari letusan masa lalu untuk menyelamatkan hari ini.
          </h1>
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
          {summary.loading && <div className="skeleton">Memuat kondisi…</div>}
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
                <dd>{top ? `${top.similarity}% kemiripan` : analog.loading ? "menghitung…" : "-"}</dd>
              </dl>
              <div className="small" style={{ marginTop: 8 }}>
                Sumber: {s?.attribution?.source}
              </div>
            </>
          )}
        </aside>
      </section>

      <section id="modul" className="modules" aria-label="Empat modul WASKITA">
        <h2 className="modules-title">Empat modul dari satu sumber data</h2>
        <div className="module-list">
          {MODULES.map((item) => (
            <Link key={item.to} to={item.to} className="module-row">
              <span className="module-name">{item.name}</span>
              <span className="module-text">{item.text}</span>
              <span className="module-go" aria-hidden="true">Buka</span>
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
