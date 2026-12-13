import { useState } from "react";
import { useVolcano } from "../App.jsx";
import { fmtDate, fmtNumber, useApi } from "../api.js";
import { ErrorState, Loading } from "../components/State.jsx";
import Term from "../components/Term.jsx";

const GEE_URL = "https://sonorous-crane-479714-s5.projects.earthengine.app/view/waskita";

const LAYERS = [
  "Poligon KRB I, II, III",
  "Distribusi & kepadatan penduduk (WorldPop)",
  "Kawasan terbangun & pertanian",
  "Jaringan sungai & jalan (OSM)",
  "Batas desa, kecamatan, kabupaten",
  "Citra Sentinel-2, DEM, kemiringan lereng",
];

export default function Dampak() {
  const { code } = useVolcano();
  const { data, loading, error, reload } = useApi(`/api/exposure?code=${code}`);
  const [frameKey, setFrameKey] = useState(0);

  const snap = data?.snapshot;

  const metrics = snap
    ? [
        { label: "Luas KRB", value: fmtNumber(snap.krb_area_km2), unit: "km²" },
        { label: "Penduduk dalam KRB", value: fmtNumber(snap.population), unit: "jiwa" },
        { label: "Kawasan terbangun", value: fmtNumber(snap.built_ha), unit: "ha" },
        { label: "Lahan pertanian", value: fmtNumber(snap.agri_ha), unit: "ha" },
      ]
    : [];

  return (
    <>
      <div className="page-head">
        <h1>Impact Simulator</h1>
        <p>
          Peta paparan <Term term="KRB" /> interaktif dari WebGIS Earth Engine: poligon
          zona rawan bencana, sebaran penduduk, permukiman, dan jaringan infrastruktur.
          Peta ini alat bantu analisis, bukan kanal peringatan resmi.
        </p>
      </div>

      <div className="impact-layout">
        <section className="card impact-map-card">
          <div className="impact-map-head">
            <h2 style={{ margin: 0 }}>Peta paparan Merapi</h2>
            <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                className="btn ghost"
                type="button"
                onClick={() => setFrameKey((value) => value + 1)}
              >
                Muat ulang peta
              </button>
              <a
                className="btn primary"
                href={GEE_URL}
                target="_blank"
                rel="noreferrer"
              >
                Buka layar penuh
              </a>
            </span>
          </div>

          <div className="impact-frame">
            <iframe
              key={frameKey}
              src={GEE_URL}
              title="Peta paparan KRB Merapi (WebGIS Earth Engine)"
              loading="lazy"
              referrerPolicy="no-referrer"
              allow="fullscreen"
            />
          </div>

          <p className="small" style={{ margin: "10px 0 0" }}>
            Peta membutuhkan koneksi internet. Bila tidak tampil, buka{" "}
            <a href={GEE_URL} target="_blank" rel="noreferrer">
              WebGIS WASKITA
            </a>{" "}
            di tab baru.
          </p>
        </section>

        <aside className="impact-side">
          <section className="card">
            <h2>Ringkasan paparan</h2>
            {loading && <Loading text="Memuat ringkasan paparan…" />}
            {error && <ErrorState message={error} onRetry={reload} />}
            {snap && (
              <>
                <div className="exposure-grid">
                  {metrics.map((item) => (
                    <div className="exposure-item" key={item.label}>
                      <b>{item.value}</b>
                      <span className="unit">{item.unit}</span>
                      <span className="small">{item.label}</span>
                    </div>
                  ))}
                </div>
                <dl className="kv" style={{ marginTop: 12 }}>
                  <dt>Sumber</dt>
                  <dd>{snap.source_label}</dd>
                  <dt>Tanggal snapshot</dt>
                  <dd>{fmtDate(snap.as_of)}</dd>
                  <dt>Penduduk</dt>
                  <dd className="small">{snap.population_source}</dd>
                </dl>
                <p className="small" style={{ marginTop: 8 }}>
                  {snap.note}
                </p>
              </>
            )}
          </section>

          <section className="card">
            <h2>Layer yang tersedia</h2>
            <ul className="layer-list">
              {LAYERS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="small" style={{ marginTop: 8 }}>
              Atur layer, geser radius referensi, dan hitung estimasi penduduk langsung
              di dalam peta.
            </p>
          </section>
        </aside>
      </div>

      <div className="banner fire" style={{ marginTop: 16 }}>
        <strong>Estimasi paparan historis, bukan prediksi korban.</strong> Radius pada
        peta adalah acuan geometris, bukan zona bahaya resmi seragam ke segala arah.
        Keputusan status dan evakuasi tetap pada ahli Badan Geologi.
      </div>
    </>
  );
}
