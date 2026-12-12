import { useState } from "react";
import { useVolcano } from "../App.jsx";
import { fmtDateTime, useApi } from "../api.js";
import { ErrorState, Loading } from "../components/State.jsx";

const STEPS = [
  { key: "waspada", label: "Waspada" },
  { key: "siaga", label: "Siaga" },
  { key: "awas", label: "Awas" },
];

export default function Sitrep() {
  const { code } = useVolcano();
  const [step, setStep] = useState("siaga");
  const [approved, setApproved] = useState(false);
  const [edited, setEdited] = useState(null);
  const { data, loading, error, reload } = useApi(`/api/sitrep?code=${code}&impact_step=${step}`, [step]);

  const text = edited ?? data?.text ?? "";

  const download = () => {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `sitrep-${code}-${new Date().toISOString().slice(0, 10)}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="page-head">
        <h1>Auto-SitRep</h1>
        <p>
          Draf laporan situasi disusun dari template deterministik (bukan model bahasa
          generatif). Setiap angka tertelusur ke sumbernya dan wajib ditinjau petugas
          sebelum disebarkan.
        </p>
      </div>

      <div className="grid split">
        <section className="card">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <h2 style={{ margin: 0 }}>Draf laporan</h2>
            <span style={{ flex: 1 }} />
            <span className={`pill ${approved ? "" : "warn"}`}>
              {approved ? "Disetujui" : "Menunggu tinjauan"}
            </span>
          </div>

          <div className="seg" style={{ marginBottom: 8 }}>
            {STEPS.map((option) => (
              <button
                key={option.key}
                className={step === option.key ? "on" : ""}
                onClick={() => {
                  setStep(option.key);
                  setEdited(null);
                  setApproved(false);
                }}
              >
                Skenario {option.label}
              </button>
            ))}
          </div>
          <div className="small" style={{ marginBottom: 10 }}>
            Skenario dampak ini adalah simulasi, bukan status resmi gunung api. Status
            resmi tetap mengikuti MAGMA/PVMBG.
          </div>

          {loading && <Loading text="Menyusun draf…" />}
          {error && <ErrorState message={error} onRetry={reload} />}

          {data && (
            <textarea
              className="sitrep"
              value={text}
              onChange={(event) => {
                setEdited(event.target.value);
                setApproved(false);
              }}
              rows={26}
              style={{ width: "100%", resize: "vertical" }}
              aria-label="Draf laporan situasi"
            />
          )}

          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            <button className="btn primary" onClick={() => setApproved(true)} disabled={!data}>
              Setujui draf
            </button>
            <button className="btn" onClick={download} disabled={!data}>
              Unduh .txt
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                setEdited(null);
                setApproved(false);
              }}
              disabled={edited === null}
            >
              Kembalikan ke versi sistem
            </button>
          </div>
        </section>

        <section className="card">
          <h2>Panel sumber angka</h2>
          {(data?.facts || []).map((fact) => (
            <div className="fact" key={fact.n}>
              <span className="n">{fact.n}</span>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <strong style={{ fontWeight: 500 }}>{fact.label}</strong>
                  <span>{fact.value}</span>
                </div>
                <div className="small" style={{ marginTop: 2 }}>
                  {fact.source}
                  {fact.matched ? " · cocok" : " · perlu tinjauan"}
                </div>
              </div>
            </div>
          ))}

          <div className="small" style={{ marginTop: 12 }}>
            Disusun {fmtDateTime(data?.generated_at)}
          </div>

          <div className="banner" style={{ marginTop: 12 }}>
            Terjemahan bahasa daerah dan penyuntingan akhir tetap memerlukan peninjauan
            manusia. Aplikasi ini bukan kanal peringatan resmi PVMBG.
          </div>
        </section>
      </div>
    </>
  );
}
