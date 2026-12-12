import { useState } from "react";
import { useVolcano } from "../App.jsx";
import { fmtNumber, useApi } from "../api.js";
import MapView from "../components/MapView.jsx";
import { ErrorState, Loading } from "../components/State.jsx";
import Term from "../components/Term.jsx";

export default function Dampak() {
  const { code } = useVolcano();
  const [stepIndex, setStepIndex] = useState(1);
  const { data, loading, error, reload } = useApi(`/api/impact?code=${code}`);

  const steps = data?.steps || [];
  const active = steps[stepIndex] || steps[0];
  const meta = data?.meta || {};
  const kecamatan = meta.all_kecamatan || [];

  return (
    <>
      <div className="page-head">
        <h1>Impact Simulator</h1>
        <p>
          Simulasi: jika dampak mencapai zona rawan bencana tertentu, kecamatan mana dan
          berapa penduduk yang berada di dalamnya. Zona berasal dari poligon{" "}
          <Term term="KRB" /> MAGMA, bukan dari penafsiran ulang status gunung api.
        </p>
      </div>

      {loading && <Loading text="Menghitung dampak…" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && (
        <>
          <section className="card">
            <h2>Pengatur skenario</h2>
            <input
              className="slider"
              type="range"
              min={0}
              max={Math.max(0, steps.length - 1)}
              step={1}
              value={stepIndex}
              onChange={(event) => setStepIndex(Number(event.target.value))}
              aria-label="Pilih skenario zona"
            />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
              {steps.map((step, index) => (
                <button
                  key={step.key}
                  className="btn ghost"
                  onClick={() => setStepIndex(index)}
                  style={{
                    fontWeight: index === stepIndex ? 700 : 400,
                    color: index === stepIndex ? "var(--fire)" : "var(--muted)",
                  }}
                >
                  {step.label}
                </button>
              ))}
            </div>
            <div className="small" style={{ marginTop: 4 }}>
              {active?.krb_label} — pusat kecamatan diuji terhadap poligon KRB.
            </div>
          </section>

          <div className="grid split" style={{ marginTop: 16 }}>
            <section className="card">
              <h2>Peta zona & jarak</h2>
              <MapView
                kecamatan={kecamatan}
                summit={meta.summit}
                krbMin={active?.krb_min || 1}
                radiusKm={data.radius_km}
              />
            </section>

            <section className="card">
              <h2>Hasil perhitungan</h2>
              <div className="stat-row">
                <div className="stat">
                  <b>{fmtNumber(active?.count)}</b>
                  <span>kecamatan</span>
                </div>
                <div className="stat">
                  <b>{fmtNumber(active?.population)}</b>
                  <span>jiwa (perkiraan)</span>
                </div>
                <div className="stat">
                  <b>{data.radius_km ?? "—"}</b>
                  <span>radius resmi (km)</span>
                </div>
              </div>

              <table style={{ marginTop: 12 }}>
                <thead>
                  <tr>
                    <th>Kecamatan</th>
                    <th>Kabupaten</th>
                    <th className="num">Jarak</th>
                    <th className="num">Penduduk</th>
                  </tr>
                </thead>
                <tbody>
                  {(active?.kecamatan || []).map((item) => (
                    <tr key={item.id || item.name}>
                      <td>
                        {item.name}
                        <span className="small"> · KRB {item.krb_level}</span>
                      </td>
                      <td className="small">{item.kabupaten}</td>
                      <td className="num">{item.distance_km} km</td>
                      <td className="num">{fmtNumber(item.population)}</td>
                    </tr>
                  ))}
                  {(active?.kecamatan || []).length === 0 && (
                    <tr>
                      <td colSpan={4} className="small">
                        Tidak ada kecamatan pada zona ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          </div>

          <div className="grid cols-3" style={{ marginTop: 16 }}>
            {steps.map((step) => (
              <div className="card" key={step.key}>
                <h2>{step.label}</h2>
                <div className="metric" style={{ fontSize: 26 }}>
                  {fmtNumber(step.population)} <small>jiwa</small>
                </div>
                <div className="small">
                  {step.count} kecamatan · ambang {step.krb_label}
                </div>
              </div>
            ))}
          </div>

          <div className="banner fire" style={{ marginTop: 16 }}>
            <strong>Simulasi, bukan status resmi.</strong> Angka penduduk masih
            perkiraan tingkat kecamatan{meta.verified ? "" : " dan belum diverifikasi BPS"}.
            Metode: {meta.method}
          </div>
        </>
      )}
    </>
  );
}
