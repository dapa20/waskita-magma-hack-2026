import { useEffect, useState } from "react";
import { useVolcano } from "../App.jsx";
import { LEVEL_TEXT, fmtDate, fmtNumber, useApi } from "../api.js";
import LineChart from "../components/LineChart.jsx";
import StackedBarChart from "../components/StackedBarChart.jsx";
import { Empty, ErrorState, Loading } from "../components/State.jsx";

const WINDOWS = [7, 14, 21];
const THRESHOLDS = [60, 70, 80];
const SPEEDS = [0.5, 1, 2, 4];

export default function TimeMachine() {
  const { code } = useVolcano();
  const eventsApi = useApi(`/api/timemachine/events?code=${code}`);
  const events = eventsApi.data?.events || [];

  const [eventId, setEventId] = useState(null);
  const activeEvent = events.find((event) => event.id === eventId) || events[0] || null;

  const [windowSize, setWindowSize] = useState(14);
  const [threshold, setThreshold] = useState(70);
  const [speed, setSpeed] = useState(1);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);

  const replayPath = activeEvent
    ? `/api/timemachine/replay?code=${code}&start=${activeEvent.start_date}&end=${activeEvent.end_date}&window=${windowSize}&threshold=${threshold}`
    : null;
  const replayApi = useApi(replayPath);

  const steps = replayApi.data?.steps || [];
  const rows = replayApi.data?.rows || [];
  const current = steps[pos] || null;

  useEffect(() => {
    setPos(0);
    setPlaying(false);
  }, [replayPath]);

  useEffect(() => {
    if (!playing) return undefined;
    if (pos >= steps.length - 1) {
      setPlaying(false);
      return undefined;
    }
    const id = setTimeout(
      () => setPos((value) => Math.min(value + 1, steps.length - 1)),
      700 / speed
    );
    return () => clearTimeout(id);
  }, [playing, pos, speed, steps.length]);

  const simValues = steps
    .map((step) => step.similarity)
    .filter((value) => value !== null && value !== undefined);
  const chartSeries =
    simValues.length > 0
      ? [
          { label: "kemiripan berjalan", values: simValues, color: "#E8571F", width: 2.6 },
          {
            label: `ambang ${threshold}%`,
            values: simValues.map(() => threshold),
            color: "#5E6659",
            dashed: true,
            width: 1.2,
          },
        ]
      : [];

  const crossed = current?.crossed;
  const hasCrossed = Boolean(replayApi.data?.crossed_at);

  return (
    <>
      <div className="page-intro span-12">
        <h2>Uji keputusan dengan data yang tersedia saat itu</h2>
        <p>
          Memutar ulang kejadian masa lalu seolah berlangsung langsung. Di setiap
          langkah, Analog Engine hanya memakai data sampai waktu simulasi - tidak ada
          kebocoran informasi masa depan.
        </p>
      </div>

      {eventsApi.loading && <Loading text="Memuat kejadian…" />}
      {eventsApi.error && <ErrorState message={eventsApi.error} onRetry={eventsApi.reload} />}

      <section className="card span-12">
        <h2>Pilih kejadian</h2>
        <div className="grid cols-3">
          {events.map((event) => (
            <button
              key={event.id}
              className="card"
              aria-pressed={activeEvent?.id === event.id}
              onClick={() => setEventId(event.id)}
              style={{
                textAlign: "left",
                cursor: "pointer",
                borderColor:
                  activeEvent?.id === event.id ? "var(--fire)" : "var(--line)",
                borderWidth: activeEvent?.id === event.id ? 2 : 1,
                font: "inherit",
                color: "inherit",
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 600 }}>
                Puncak {fmtDate(event.peak_date)}
              </div>
              <div className="small" style={{ marginTop: 4 }}>
                {fmtNumber(event.peak_total)} gempa/hari · {event.days} hari konteks
              </div>
              <div className="small">
                {fmtDate(event.start_date)} – {fmtDate(event.end_date)}
              </div>
            </button>
          ))}
          {events.length === 0 && !eventsApi.loading && (
            <Empty text="Belum ada kejadian yang bisa diputar ulang." />
          )}
        </div>
      </section>

      <div className="workspace-grid replay-workspace span-12">
        <section className="card">
          <h2>Pengaturan</h2>
          <div style={{ display: "grid", gap: 14 }}>
            <div>
              <div className="small" style={{ marginBottom: 6 }}>
                Jendela pembanding
              </div>
              <div className="seg">
                {WINDOWS.map((option) => (
                  <button
                    key={option}
                    className={windowSize === option ? "on" : ""}
                    aria-pressed={windowSize === option}
                    onClick={() => setWindowSize(option)}
                  >
                    {option} hari
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="small" style={{ marginBottom: 6 }}>
                Ambang kemiripan
              </div>
              <div className="seg">
                {THRESHOLDS.map((option) => (
                  <button
                    key={option}
                    className={threshold === option ? "on" : ""}
                    aria-pressed={threshold === option}
                    onClick={() => setThreshold(option)}
                  >
                    {option}%
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="small" style={{ marginBottom: 6 }}>
                Kecepatan
              </div>
              <div className="seg">
                {SPEEDS.map((option) => (
                  <button
                    key={option}
                    className={speed === option ? "on" : ""}
                    aria-pressed={speed === option}
                    onClick={() => setSpeed(option)}
                  >
                    {option}×
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="card">
          <h2>Kontrol pemutaran</h2>
          <div className="stat-row" style={{ marginBottom: 12 }}>
            <div className="stat">
              <b>{current?.similarity ?? "-"}%</b>
              <span>kemiripan berjalan</span>
            </div>
            <div className="stat">
              <b>{current ? LEVEL_TEXT[current.level] || current.level : "-"}</b>
              <span>level resmi saat itu</span>
            </div>
            <div className="stat">
              <b>{current ? fmtNumber(current.total) : "-"}</b>
              <span>gempa hari itu</span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <button className="btn" onClick={() => setPlaying((value) => !value)}>
              {playing ? "Jeda" : "Putar"}
            </button>
            <button className="btn ghost" onClick={() => { setPos(0); setPlaying(false); }}>
              Ulang
            </button>
            <span className="small">
              Langkah {steps.length ? pos + 1 : 0} / {steps.length}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={Math.max(0, steps.length - 1)}
            value={pos}
            onChange={(event) => setPos(Number(event.target.value))}
            style={{ width: "100%", marginTop: 12 }}
            aria-label="Posisi pemutaran"
          />

          {current && (
            <div className="small" style={{ marginTop: 8 }}>
              Tanggal simulasi: <strong>{fmtDate(current.date)}</strong>
              {crossed && (
                <span
                  style={{
                    marginLeft: 8,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: "var(--fire)",
                    color: "#fff",
                    fontSize: 11.5,
                  }}
                >
                  Ambang {threshold}% terlampaui
                </span>
              )}
            </div>
          )}
          {hasCrossed && (
            <div className="small" style={{ marginTop: 4 }}>
              Pertama melampaui ambang pada {fmtDate(replayApi.data.crossed_at)}.
            </div>
          )}
        </section>
      </div>

      {replayApi.loading && <Loading text="Menyiapkan pemutaran…" />}
      {replayApi.error && <ErrorState message={replayApi.error} onRetry={replayApi.reload} />}

      {rows.length > 0 && (
        <section className="card span-12">
          <h2>Grafik kegempaan (bagian terang = sudah diputar)</h2>
          <StackedBarChart rows={rows} types={Object.keys(
            rows.reduce((acc, row) => ({ ...acc, ...row.by_type }), {})
          )} playedIndex={steps.length ? pos : null} />
        </section>
      )}

      {chartSeries.length > 0 && (
        <section className="card span-12">
          <h2>Kemiripan berjalan</h2>
          <LineChart series={chartSeries} />
          <div className="small" style={{ marginTop: 6 }}>
            Skor relatif terhadap seluruh jendela historis yang diuji pada saat itu;
            menunjukkan kesamaan pola data, bukan peluang kejadian.
          </div>
        </section>
      )}

      {activeEvent && (
        <section className="card span-12">
          <h2>Perbandingan garis waktu</h2>
          <dl className="kv">
            <dt>Kejadian</dt>
            <dd>
              {fmtDate(activeEvent.start_date)} – {fmtDate(activeEvent.end_date)}
            </dd>
            <dt>Puncak kegempaan</dt>
            <dd>
              {fmtDate(activeEvent.peak_date)} · {fmtNumber(activeEvent.peak_total)} gempa/hari
            </dd>
            <dt>Ambang terlampaui</dt>
            <dd>{replayApi.data?.crossed_at ? fmtDate(replayApi.data.crossed_at) : "belum"}</dd>
            <dt>Perubahan level resmi</dt>
            <dd>
              {(replayApi.data?.level_changes || []).length === 0
                ? "Tidak ada perubahan level pada rentang ini"
                : `${replayApi.data.level_changes.length} perubahan`}
            </dd>
          </dl>
          <div className="banner" style={{ marginTop: 12 }}>
            Skor kemiripan menunjukkan kesamaan pola data, bukan probabilitas letusan.
            Keputusan status dan evakuasi tetap pada ahli Badan Geologi.
          </div>
        </section>
      )}
    </>
  );
}
