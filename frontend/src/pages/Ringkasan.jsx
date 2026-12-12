import { Link } from "react-router-dom";
import { useVolcano } from "../App.jsx";
import {
  LEVEL_COLORS,
  dataAge,
  fmtAge,
  fmtDate,
  fmtNumber,
  noticeTime,
  useApi,
} from "../api.js";
import StackedBarChart from "../components/StackedBarChart.jsx";
import { useState } from "react";

export default function Ringkasan() {
  const { code } = useVolcano();
  const [days, setDays] = useState(14);
  const summary = useApi(`/api/summary?code=${code}`);
  const series = useApi(`/api/series?code=${code}&days=${days}`, [days]);
  const analog = useApi(`/api/analog?code=${code}&window=14`);

  const s = summary.data;
  const level = s?.volcano?.level;
  const topAnalog = analog.data?.matches?.[0];
  const age = dataAge(s?.attribution?.data_updated_at);

  return (
    <>
      <div className="page-head">
        <h1>
          {s?.volcano?.name || code} · kondisi terkini
        </h1>
        <p>
          Ringkasan tingkat aktivitas, kegempaan, dan rekomendasi resmi. Semua angka
          berasal dari laporan MAGMA; aplikasi ini tidak menafsirkan ulang status.
        </p>
        {age && (
          <div style={{ marginTop: 8 }}>
            <span className={`pill ${age.level === "stale" ? "stale" : age.level === "aging" ? "aging" : ""}`}>
              Data MAGMA {fmtAge(age.hours)}
              {age.level === "stale" ? " · perlu pembaruan" : ""}
            </span>
          </div>
        )}
      </div>

      {summary.loading && <div className="loading-bar" style={{ marginBottom: 12 }} />}
      {summary.error && <p className="error">{summary.error}</p>}

      <div className="grid cols-3">
        <section className="card">
          <h2>Tingkat aktivitas</h2>
          <div className="level-line">
            <span className="dot" style={{ background: LEVEL_COLORS[level] || "#ccc" }} />
            <div>
              <div className="level-name">{s?.volcano?.level_label || "—"}</div>
              <div className="small">
                {s?.volcano?.since_date
                  ? `Berlaku sejak ${fmtDate(s.volcano.since_date)}`
                  : "—"}
              </div>
            </div>
          </div>
        </section>

        <section className="card">
          <h2>
            {s?.seismic_last_24h?.complete === false
              ? `Gempa s.d. ${noticeTime(s?.seismic_last_24h?.noticenumber)}`
              : "Gempa 24 jam"}
          </h2>
          <div className="metric">
            {fmtNumber(s?.seismic_last_24h?.total)}{" "}
            <small>kejadian</small>
          </div>
          <div className="small" style={{ marginTop: 4 }}>
            Laporan {noticeTime(s?.seismic_last_24h?.noticenumber)} ·{" "}
            {fmtDate(s?.seismic_last_24h?.report_date)}
            {s?.seismic_last_24h?.complete === false && " · belum 24 jam penuh"}
          </div>
        </section>

        <section className="card">
          <h2>Analog teratas</h2>
          {topAnalog ? (
            <>
              <div className="metric">
                {topAnalog.similarity}% <small>kemiripan pola</small>
              </div>
              <div className="small" style={{ marginTop: 4 }}>
                {fmtDate(topAnalog.start_date)} – {fmtDate(topAnalog.end_date)}
              </div>
              <Link className="small" to="/analog" style={{ display: "inline-block", marginTop: 6 }}>
                Lihat Analog Engine →
              </Link>
            </>
          ) : (
            <div className="skeleton">Menghitung pembanding historis…</div>
          )}
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>Kegempaan harian</h2>
          <span style={{ flex: 1 }} />
          <div className="seg">
            {[14, 30, 90].map((option) => (
              <button
                key={option}
                className={days === option ? "on" : ""}
                onClick={() => setDays(option)}
              >
                {option} hari
              </button>
            ))}
          </div>
        </div>
        {series.loading && <div className="skeleton">Memuat seri…</div>}
        {series.error && <p className="error">{series.error}</p>}
        {series.data && (
          <>
            <StackedBarChart rows={series.data.series} types={series.data.types} />
            <div className="small" style={{ marginTop: 8 }}>
              Batang bertumpuk per jenis gempa. Titik jingga menandai hari yang
              laporannya belum mencakup 24 jam penuh.
            </div>
          </>
        )}
      </section>

      <div className="grid split" style={{ marginTop: 16 }}>
        <section className="card">
          <h2>Rekomendasi resmi terbaru</h2>
          <p className="rec">{s?.latest_report?.rekomendasi || "—"}</p>
        </section>

        <section className="card">
          <h2>Rincian gempa 24 jam</h2>
          <table>
            <thead>
              <tr>
                <th>Jenis gempa</th>
                <th className="num">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {(s?.seismic_last_24h?.by_type || []).map((row) => (
                <tr key={row.quake_type}>
                  <td>{row.quake_type}</td>
                  <td className="num">{row.count}</td>
                </tr>
              ))}
              {(s?.seismic_last_24h?.by_type || []).length === 0 && (
                <tr>
                  <td colSpan={2} className="small">
                    Tidak ada data.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>

      <div className="grid cols-3" style={{ marginTop: 16 }}>
        <Link className="card" to="/analog" style={{ textDecoration: "none" }}>
          <h2>Analog Engine</h2>
          <div className="small">
            Kejadian masa lalu mana yang polanya paling mirip, dan apa yang terjadi
            setelahnya?
          </div>
        </Link>
        <Link className="card" to="/dampak" style={{ textDecoration: "none" }}>
          <h2>Impact Simulator</h2>
          <div className="small">
            Jika dampak mencapai zona tertentu, siapa dan apa yang terdampak?
          </div>
        </Link>
        <Link className="card" to="/sitrep" style={{ textDecoration: "none" }}>
          <h2>Auto-SitRep</h2>
          <div className="small">
            Draf laporan situasi dan imbauan dengan setiap angka tertaut ke sumbernya.
          </div>
        </Link>
        <Link className="card" to="/timemachine" style={{ textDecoration: "none" }}>
          <h2>Time Machine</h2>
          <div className="small">
            Putar ulang kejadian nyata masa lalu untuk pelatihan dan peragaan sistem.
          </div>
        </Link>
      </div>

      <div className="banner" style={{ marginTop: 16 }}>
        Data terakhir diperbarui {fmtDate(s?.latest_report?.report_date)}. Aplikasi ini
        bukan kanal peringatan resmi PVMBG; keputusan status dan evakuasi tetap pada
        ahli Badan Geologi.
      </div>
    </>
  );
}
