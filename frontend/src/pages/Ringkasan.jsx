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
import MapView from "../components/MapView.jsx";
import { ErrorState, Loading } from "../components/State.jsx";
import { useState } from "react";

function completenessPct(notice) {
  if (!notice || notice.length < 12) return null;
  const hh = Number(notice.slice(8, 10));
  const mm = Number(notice.slice(10, 12));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
  const hours = Math.min(24, hh + mm / 60);
  return Math.round((hours / 24) * 100);
}

export default function Ringkasan() {
  const { code } = useVolcano();
  const [days, setDays] = useState(14);
  const summary = useApi(`/api/summary?code=${code}`);
  const series = useApi(`/api/series?code=${code}&days=${days}`, [days]);
  const analog = useApi(`/api/analog?code=${code}&window=14`);
  const impact = useApi(`/api/impact?code=${code}`);

  const s = summary.data;
  const level = s?.volcano?.level;
  const topAnalog = analog.data?.matches?.[0];
  const age = dataAge(s?.attribution?.data_updated_at);
  const pct = completenessPct(s?.seismic_last_24h?.noticenumber);

  const rows = series.data?.series || [];
  const complete = rows.filter((row) => row.complete !== false);
  const lastC = complete[complete.length - 1];
  const prevC = complete[complete.length - 2];
  const avg7 =
    complete.length > 0
      ? Math.round(
          complete.slice(-7).reduce((acc, row) => acc + row.total, 0) /
            Math.min(7, complete.length)
        )
      : null;
  const delta =
    lastC && prevC && prevC.total > 0
      ? Math.round(((lastC.total - prevC.total) / prevC.total) * 100)
      : null;

  const byType = s?.seismic_last_24h?.by_type || [];
  const maxCount = Math.max(1, ...byType.map((row) => row.count));
  const kecamatan = impact.data?.meta?.all_kecamatan || [];
  const summit = impact.data?.meta?.summit;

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

      {summary.loading && <Loading text="Memuat ringkasan…" />}
      {summary.error && <ErrorState message={summary.error} onRetry={summary.reload} />}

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
          {pct !== null && (
            <div style={{ marginTop: 8 }}>
              <span className={`pill ${pct < 100 ? "aging" : ""}`}>
                Kelengkapan data {pct}%
              </span>
            </div>
          )}
          {delta !== null && (
            <div className="small" style={{ marginTop: 6 }}>
              Hari lengkap terakhir{" "}
              {delta > 0 ? "naik" : delta < 0 ? "turun" : "setara"}{" "}
              <strong
                style={{
                  color: delta > 0 ? "var(--fire)" : delta < 0 ? "var(--l1)" : "inherit",
                }}
              >
                {delta > 0 ? "+" : ""}
                {delta}%
              </strong>
              {avg7 !== null && <> · rata-rata 7 hari {fmtNumber(avg7)}</>}
            </div>
          )}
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
            <Loading text="Menghitung pembanding historis…" />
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
        {series.loading && <Loading text="Memuat seri kegempaan…" />}
        {series.error && <ErrorState message={series.error} onRetry={series.reload} />}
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
          <h2>Distribusi gempa 24 jam</h2>
          <table>
            <thead>
              <tr>
                <th>Jenis gempa</th>
                <th className="num">Jumlah</th>
                <th>Proporsi</th>
              </tr>
            </thead>
            <tbody>
              {byType.map((row) => (
                <tr key={row.quake_type}>
                  <td>{row.quake_type}</td>
                  <td className="num">{row.count}</td>
                  <td style={{ minWidth: 90 }}>
                    <span className="dist-track">
                      <span
                        className="dist-bar"
                        style={{ width: `${(row.count / maxCount) * 100}%` }}
                      />
                    </span>
                  </td>
                </tr>
              ))}
              {byType.length === 0 && (
                <tr>
                  <td colSpan={3} className="small">
                    Tidak ada data.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Lokasi gunung api & jangkauan kecamatan</h2>
        {impact.loading && <Loading text="Memuat peta…" />}
        {impact.error && <ErrorState message={impact.error} onRetry={impact.reload} />}
        {kecamatan.length > 0 && (
          <>
            <MapView
              kecamatan={kecamatan}
              summit={summit}
              krbMin={1}
              radiusKm={impact.data?.radius_km}
              height={280}
            />
            <div className="small" style={{ marginTop: 8 }}>
              Peta skematik: pusat kecamatan dan jarak dari puncak, bukan basemap
              topografi. Analisis spasial lengkap ada di Impact Simulator.
            </div>
          </>
        )}
      </section>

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
