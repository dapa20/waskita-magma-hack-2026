import { Link } from "react-router-dom";
import { useState } from "react";
import { useVolcano } from "../App.jsx";
import {
  LEVEL_COLORS,
  fmtDate,
  fmtNumber,
  noticeTime,
  useApi,
} from "../api.js";
import StackedBarChart from "../components/StackedBarChart.jsx";
import MapView from "../components/MapView.jsx";
import { ErrorState, Loading } from "../components/State.jsx";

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
  const latest = s?.latest_report;

  return (
    <>
      {summary.loading && <div className="span-12"><Loading text="Memuat ringkasan..." /></div>}
      {summary.error && (
        <div className="span-12">
          <ErrorState message={summary.error} onRetry={summary.reload} />
        </div>
      )}

      <section className="card stat-card status-card span-3">
        <span className="stat-label">Tingkat aktivitas</span>
        <div className="level-line">
          <span className="dot" style={{ background: LEVEL_COLORS[level] || "#ccc" }} />
          <span className="stat-value" style={{ fontSize: 24 }}>
            {s?.volcano?.level_label || "-"}
          </span>
        </div>
        <span className="stat-meta">
          {s?.volcano?.since_date ? `Berlaku sejak ${fmtDate(s.volcano.since_date)}` : "-"}
        </span>
      </section>

      <section className="card stat-card span-3">
        <span className="stat-label">
          {s?.seismic_last_24h?.complete === false
            ? `Gempa s.d. ${noticeTime(s?.seismic_last_24h?.noticenumber)}`
            : "Gempa 24 jam"}
        </span>
        <span className="stat-value">{fmtNumber(s?.seismic_last_24h?.total)}</span>
        <span className="stat-meta">
          kejadian, laporan {noticeTime(s?.seismic_last_24h?.noticenumber)} ·{" "}
          {fmtDate(s?.seismic_last_24h?.report_date)}
          {s?.seismic_last_24h?.complete === false ? " · belum 24 jam penuh" : ""}
        </span>
      </section>

      <section className="card stat-card span-3">
        <span className="stat-label">Kelengkapan data</span>
        <span className="stat-value">{pct === null ? "-" : `${pct}%`}</span>
        <span className="stat-meta">
          {pct === null
            ? "noticenumber belum tersedia"
            : pct < 100
              ? `Cakupan ${noticeTime(s?.seismic_last_24h?.noticenumber)} dari 24 jam`
              : "Mencakup 24 jam penuh"}
        </span>
        {delta !== null && (
          <span className="stat-meta">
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
            {avg7 !== null ? ` · rata-rata 7 hari ${fmtNumber(avg7)}` : ""}
          </span>
        )}
      </section>

      <section className="card stat-card span-3">
        <span className="stat-label">Analog teratas</span>
        <span className="stat-value">
          {topAnalog ? `${topAnalog.similarity}%` : "-"}
        </span>
        <span className="stat-meta">
          {topAnalog
            ? `${fmtDate(topAnalog.start_date)} sampai ${fmtDate(topAnalog.end_date)}`
            : analog.loading
              ? "Menghitung pembanding historis"
              : "Belum tersedia"}
        </span>
        <Link className="stat-link" to="/analog">
          Lihat Analog Engine
        </Link>
      </section>

      <section className="card analytics-primary span-8">
        <div className="panel-head">
          <h2>Kegempaan harian</h2>
          <div className="seg">
            {[14, 30, 90].map((option) => (
              <button
                key={option}
                className={days === option ? "on" : ""}
                aria-pressed={days === option}
                onClick={() => setDays(option)}
              >
                {option} hari
              </button>
            ))}
          </div>
        </div>
        {series.loading && <Loading text="Memuat seri kegempaan..." />}
        {series.error && <ErrorState message={series.error} onRetry={series.reload} />}
        {series.data && (
          <>
            <StackedBarChart rows={series.data.series} types={series.data.types} />
            <p className="small" style={{ margin: "8px 0 0" }}>
              Batang bertumpuk per jenis gempa. Titik jingga menandai hari yang
              laporannya belum mencakup 24 jam penuh.
            </p>
          </>
        )}
      </section>

      <section className="card span-4">
        <div className="panel-head">
          <h2>Peta ringkas</h2>
          <Link className="stat-link" to="/dampak">
            Detail
          </Link>
        </div>
        {impact.loading && <Loading text="Memuat peta..." />}
        {impact.error && <ErrorState message={impact.error} onRetry={impact.reload} />}
        {kecamatan.length > 0 && (
          <>
            <MapView
              kecamatan={kecamatan}
              summit={summit}
              krbMin={1}
              radiusKm={impact.data?.radius_km}
              height={300}
              compact
            />
            <p className="small" style={{ margin: "8px 0 0" }}>
              Skematik pusat kecamatan dan jarak dari puncak. Peta paparan lengkap ada
              di Impact Simulator.
            </p>
          </>
        )}
      </section>

      <section className="card span-5">
        <div className="panel-head">
          <h2>Distribusi jenis gempa 24 jam</h2>
        </div>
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
                <td style={{ minWidth: 80 }}>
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

      <section className="card official-context span-7">
        <div className="panel-head">
          <h2>Rekomendasi resmi terbaru</h2>
          <span className="small">
            {latest?.noticenumber ? `No. ${latest.noticenumber}` : "-"}
          </span>
        </div>
        <p className="rec">{latest?.rekomendasi || "-"}</p>
        <p className="small" style={{ margin: "8px 0 0" }}>
          Dikutip apa adanya dari MAGMA/PVMBG, laporan {fmtDate(latest?.report_date)}.
        </p>
      </section>

      <section className="card span-12">
        <div className="panel-head">
          <h2>Laporan terakhir</h2>
          <Link className="stat-link" to="/laporan">
            Semua laporan
          </Link>
        </div>
        <div className="last-report">
          <div>
            <div className="last-report-no mono">{latest?.noticenumber || "-"}</div>
            <div className="small">
              {fmtDate(latest?.report_date)} · {latest?.level_label || "-"}
            </div>
          </div>
          <div className="last-report-types">
            {byType.slice(0, 5).map((row) => (
              <span className="chip" key={row.quake_type}>
                {row.quake_type} {row.count}
              </span>
            ))}
            {byType.length === 0 && <span className="small">Tidak ada gempa tercatat.</span>}
          </div>
        </div>
      </section>

      <div className="banner span-12">
        Data terakhir diperbarui {fmtDate(latest?.report_date)}. Aplikasi ini bukan
        kanal peringatan resmi PVMBG; keputusan status dan evakuasi tetap pada ahli
        Badan Geologi.
      </div>
    </>
  );
}
