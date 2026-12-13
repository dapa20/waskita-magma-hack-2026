import { useState } from "react";
import { useVolcano } from "../App.jsx";
import { LEVEL_TEXT, fmtDate, useApi } from "../api.js";
import LineChart from "../components/LineChart.jsx";
import { Empty, ErrorState, Loading } from "../components/State.jsx";
import Term from "../components/Term.jsx";

const WINDOWS = [7, 14, 21, 30];
const HORIZONS = [7, 14, 30];

function PerTypeTable({ current = {}, match = {} }) {
  const names = Array.from(new Set([...Object.keys(current || {}), ...Object.keys(match || {})]));
  if (names.length === 0) {
    return <div className="small">Tidak ada data jenis gempa pada jendela ini.</div>;
  }
  const rows = names
    .map((name) => ({
      name,
      now: current?.[name] || 0,
      past: match?.[name] || 0,
    }))
    .sort((a, b) => b.now + b.past - (a.now + a.past));

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Jenis gempa</th>
            <th className="num">Kini</th>
            <th className="num">Analog</th>
            <th className="num">Selisih</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const diff = row.now - row.past;
            return (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td className="num">{row.now}</td>
                <td className="num">{row.past}</td>
                <td
                  className="num"
                  style={{ color: diff > 0 ? "var(--fire)" : diff < 0 ? "var(--l1)" : "inherit" }}
                >
                  {diff > 0 ? "+" : ""}
                  {diff}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Analog() {
  const { code } = useVolcano();
  const [windowSize, setWindowSize] = useState(14);
  const [horizon, setHorizon] = useState(14);
  const [selected, setSelected] = useState(0);

  const result = useApi(
    `/api/analog?code=${code}&window=${windowSize}&horizon=${horizon}`,
    [windowSize, horizon]
  );
  const overlay = useApi(`/api/analog/overlay?code=${code}&window=${windowSize}`, [windowSize]);

  const data = result.data;
  const matches = data?.matches || [];
  const active = matches[selected] || matches[0];

  const palette = ["#0E5C67", "#217A66", "#58708F"];
  const chartSeries = [];
  if (overlay.data?.current?.length) {
    chartSeries.push({
      label: data?.current?.start ? `Kini (${fmtDate(data.current.start)})` : "Kini",
      values: overlay.data.current,
      color: "#E8571F",
      width: 3,
    });
  }
  (overlay.data?.overlays || []).forEach((item, index) => {
    chartSeries.push({
      label: item.label,
      values: item.values,
      color: palette[index % palette.length],
      dashed: true,
      width: 1.6,
    });
  });

  return (
    <>
      <div className="page-intro span-12">
        <h2>Cari pola historis yang paling dekat</h2>
        <p>
          Membandingkan pola {windowSize} hari terakhir dengan seluruh riwayat gunung
          api yang sama memakai <Term term="DTW" />. Skor menunjukkan kesamaan pola
          data, bukan peluang kejadian.
        </p>
      </div>

      <div className="workspace-grid analog-workspace span-12">
        <section className="card">
          <h2>Pengaturan</h2>
              <div className="control-stack">
            <div>
              <div className="small" style={{ marginBottom: 6 }}>
                Jendela waktu yang dibandingkan
              </div>
              <div className="seg">
                {WINDOWS.map((option) => (
                  <button
                    key={option}
                    className={windowSize === option ? "on" : ""}
                    aria-pressed={windowSize === option}
                    onClick={() => {
                      setWindowSize(option);
                      setSelected(0);
                    }}
                  >
                    {option} hari
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="small" style={{ marginBottom: 6 }}>
                Horizon "apa yang terjadi setelahnya"
              </div>
              <div className="seg">
                {HORIZONS.map((option) => (
                  <button
                    key={option}
                    className={horizon === option ? "on" : ""}
                    aria-pressed={horizon === option}
                    onClick={() => {
                      setHorizon(option);
                      setSelected(0);
                    }}
                  >
                    {option} hari
                  </button>
                ))}
              </div>
            </div>
            <dl className="kv">
              <dt>Basis data</dt>
              <dd>{data ? `${data.sample_size} hari riwayat` : "-"}</dd>
              <dt>Kondisi kini</dt>
              <dd>
                {data?.current?.start
                  ? `${fmtDate(data.current.start)} – ${fmtDate(data.current.end)}`
                  : "-"}
              </dd>
              <dt>Keyakinan</dt>
              <dd style={{ textTransform: "capitalize" }}>
                {data?.confidence || "-"}
                <span className="small">
                  {" "}
                  (dasar: {data?.sample_size || 0} hari, minimal 40 hari untuk pencarian
                  layak)
                </span>
              </dd>
            </dl>
          </div>
        </section>

        <section className="card">
          <h2>Grafik tumpang tindih</h2>
          {overlay.loading && <Loading text="Menyiapkan grafik…" />}
          {overlay.data && chartSeries.length > 0 && (
            <>
              <LineChart series={chartSeries} />
              <div className="small" style={{ marginTop: 6 }}>
                Garis tebal = kondisi sekarang. Garis putus-putus = tiga kejadian
                historis termirip. Nilai ternormalisasi (z-score).
              </div>
            </>
          )}
        </section>
      </div>

      {result.loading && <Loading text="Mencari analog…" />}
      {result.error && <ErrorState message={result.error} onRetry={result.reload} />}

      <section className="card span-12">
        <h2>Cara membaca skor dan batasannya</h2>
        <div className="method-grid">
          <div>
            <h3>Rumus kemiripan</h3>
            <p className="small">
              Tiap jenis gempa dinormalisasi <Term term="z-score" />, lalu jendela kondisi kini
              dibandingkan dengan semua jendela historis memakai <Term term="DTW" />. Skor =
              100 x (1 - jarak_terbaik / jarak_terburuk). Nilai 100% berarti pola paling
              mirip di antara kandidat pada pencarian itu, bukan peluang letusan.
            </p>
          </div>
          <div>
            <h3>Menghindari kemiripan semu</h3>
            <p className="small">
              Normalisasi z-score mencegah jenis gempa berangka besar mendominasi. DTW
              toleran terhadap pergeseran dan beda kecepatan pola. Kandidat yang tumpang
              tindih dibuang agar satu kejadian muncul sekali, dan hari terakhir
              dikecualikan dari pencarian agar tidak mencocokkan data dengan dirinya
              sendiri.
            </p>
          </div>
          <div>
            <h3>Data kosong dan tidak lengkap</h3>
            <p className="small">
              Hari tanpa laporan dilewati, bukan diisi nol, karena ketiadaan laporan
              berarti data tidak tersedia, bukan berarti tidak ada gempa. Hari berjalan
              yang belum mencakup 24 jam ditandai pada grafik.
            </p>
          </div>
          <div>
            <h3>Keterbatasan DTW</h3>
            <p className="small">
              Hasil bergantung pada panjang dan kualitas riwayat. Riwayat pendek membuat
              analog kurang andal dan ditandai keyakinan rendah. DTW tidak memahami
              makna fisik parameter, hanya bentuk pola, sehingga tetap perlu penilaian
              ahli.
            </p>
          </div>
        </div>
      </section>

      <section className="card span-12">
        <h2>Kejadian historis termirip</h2>
        {matches.length === 0 && !result.loading && (
          <Empty text={data?.note || "Belum ada analog yang layak."} />
        )}
        <div className="grid cols-3">
          {matches.map((match, index) => (
            <button
              key={match.end_date}
              className="card"
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
              style={{
                textAlign: "left",
                cursor: "pointer",
                borderColor: index === selected ? "var(--fire)" : "var(--line)",
                borderWidth: index === selected ? 2 : 1,
                font: "inherit",
                color: "inherit",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em" }}>
                  {match.similarity}%
                </span>
                <span className="small">kemiripan</span>
              </div>
              <div style={{ fontSize: 13.5, marginTop: 4 }}>
                {fmtDate(match.start_date, { day: "numeric", month: "short", year: "numeric" })} –{" "}
                {fmtDate(match.end_date, { day: "numeric", month: "short", year: "numeric" })}
              </div>
              <div className="small" style={{ marginTop: 6 }}>
                Level {LEVEL_TEXT[match.level_start] || "-"} →{" "}
                {LEVEL_TEXT[match.level_end] || "-"}
                {match.peak_date && (
                  <>
                    {" · "}puncak gempa {match.peak_total} pada +{match.peak_days_after} hari
                  </>
                )}
              </div>
            </button>
          ))}
        </div>
      </section>

      {active && (
        <section className="card span-12">
          <h2>Garis waktu setelah kejadian terpilih</h2>

          <div className="timeline" aria-label="Garis waktu kejadian">
            <span className="timeline-node start">
              <b>{fmtDate(active.start_date, { day: "numeric", month: "short" })}</b>
              <span className="small">Awal jendela</span>
            </span>
            <span className="timeline-track" />
            <span className="timeline-node peak">
              <b>
                {active.peak_date
                  ? fmtDate(active.peak_date, { day: "numeric", month: "short" })
                  : "-"}
              </b>
              <span className="small">Puncak {active.peak_total} gempa</span>
            </span>
            <span className="timeline-track" />
            <span className="timeline-node end">
              <b>{fmtDate(active.end_date, { day: "numeric", month: "short" })}</b>
              <span className="small">Akhir jendela</span>
            </span>
          </div>

          <div className="stat-row" style={{ marginBottom: 12 }}>
            <div className="stat">
              <b>{active.similarity}%</b>
              <span>skor kemiripan</span>
            </div>
            <div className="stat">
              <b>{active.peak_total}</b>
              <span>puncak gempa/hari</span>
            </div>
            <div className="stat">
              <b>{active.peak_days_after ?? "-"}</b>
              <span>hari ke puncak</span>
            </div>
            <div className="stat">
              <b>
                {LEVEL_TEXT[active.level_start] || "-"} → {LEVEL_TEXT[active.level_end] || "-"}
              </b>
              <span>level aktivitas</span>
            </div>
          </div>

          <h3 style={{ margin: "4px 0 8px", fontSize: 13 }}>Perbandingan per jenis gempa</h3>
          <PerTypeTable current={data?.current?.by_type} match={active.by_type} />

          {active.level_changes.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Perubahan level</th>
                </tr>
              </thead>
              <tbody>
                {active.level_changes.map((change) => (
                  <tr key={change.date}>
                    <td>{fmtDate(change.date)}</td>
                    <td>
                      {LEVEL_TEXT[change.from] || change.from} →{" "}
                      {LEVEL_TEXT[change.to] || change.to}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="small">
              Tidak ada perubahan level aktivitas pada jendela kejadian ini; level
              bertahan {LEVEL_TEXT[active.level_start] || "-"}.
            </div>
          )}

          <div className="banner" style={{ marginTop: 12 }}>
            Skor kemiripan menunjukkan kesamaan pola data, bukan probabilitas. Keputusan
            status dan evakuasi tetap pada ahli Badan Geologi.
          </div>
        </section>
      )}
    </>
  );
}
