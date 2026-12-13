import { useRef, useState } from "react";
import { useVolcano } from "../App.jsx";
import { fmtDate, fmtNumber, useApi } from "../api.js";
import MapView from "../components/MapView.jsx";
import { ErrorState, Loading } from "../components/State.jsx";
import Term from "../components/Term.jsx";

const GEE_URL = "https://sonorous-crane-479714-s5.projects.earthengine.app/view/waskita";

const KRB_LEGEND = [
  { label: "KRB III", color: "#DC2626" },
  { label: "KRB II", color: "#F97316" },
  { label: "KRB I", color: "#FACC15" },
];

const LAYERS = [
  "Poligon KRB I, II, III",
  "Distribusi dan kepadatan penduduk (WorldPop)",
  "Kawasan terbangun dan pertanian",
  "Jaringan sungai dan jalan (OSM)",
  "Batas desa, kecamatan, kabupaten",
  "Citra Sentinel-2, DEM, kemiringan lereng",
];

export default function Dampak() {
  const { code } = useVolcano();
  const { data, loading, error, reload } = useApi(`/api/exposure?code=${code}`);
  const impact = useApi(`/api/impact?code=${code}`);
  const [frameKey, setFrameKey] = useState(0);
  const [mapMode, setMapMode] = useState("interactive");
  const [expanded, setExpanded] = useState(false);
  const mapRef = useRef(null);

  const snap = data?.snapshot;
  const kecamatan = impact.data?.meta?.all_kecamatan || [];
  const summit = impact.data?.meta?.summit;

  const metrics = snap
    ? [
        { label: "Luas KRB", value: fmtNumber(snap.krb_area_km2), unit: "km2" },
        { label: "Penduduk dalam KRB", value: fmtNumber(snap.population), unit: "jiwa" },
        { label: "Kawasan terbangun", value: fmtNumber(snap.built_ha), unit: "ha" },
        { label: "Lahan pertanian", value: fmtNumber(snap.agri_ha), unit: "ha" },
      ]
    : [];

  const toggleFullscreen = () => {
    const node = mapRef.current;
    if (!node) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      node.requestFullscreen?.();
    }
  };

  return (
    <>
      <section className="card map-card span-12">
        <div className="map-toolbar">
          <div>
            <h2 style={{ margin: 0 }}>Peta paparan Merapi</h2>
            <span className="small">
              WebGIS Earth Engine. Legenda zona rawan bencana ada di kiri bawah peta.
            </span>
          </div>
          <div className="map-actions">
            <div className="seg" role="tablist" aria-label="Mode tampilan peta">
              <button
                type="button"
                className={mapMode === "interactive" ? "on" : ""}
                aria-pressed={mapMode === "interactive"}
                onClick={() => setMapMode("interactive")}
              >
                Peta Interaktif
              </button>
              <button
                type="button"
                className={mapMode === "gee" ? "on" : ""}
                aria-pressed={mapMode === "gee"}
                onClick={() => setMapMode("gee")}
              >
                WebGIS GEE
              </button>
            </div>
            {mapMode === "gee" && (
              <>
                <button
                  className="btn ghost"
                  type="button"
                  onClick={() => setFrameKey((value) => value + 1)}
                >
                  Muat ulang
                </button>
                <button className="btn ghost" type="button" onClick={toggleFullscreen}>
                  Layar penuh
                </button>
              </>
            )}
            <a className="btn primary" href={GEE_URL} target="_blank" rel="noreferrer">
              Buka WebGIS
            </a>
          </div>
        </div>

        {mapMode === "gee" ? (
          <>
            <div className="map-stage" ref={mapRef}>
              <iframe
                key={frameKey}
                src={GEE_URL}
                title="Peta paparan KRB Merapi (WebGIS Earth Engine)"
                loading="lazy"
                referrerPolicy="no-referrer"
                allow="fullscreen"
              />
            </div>
            <div className="map-legend-bar" aria-label="Legenda zona KRB">
              <span className="map-legend-title">
                Zona <Term term="KRB" />:
              </span>
              {KRB_LEGEND.map((item) => (
                <span className="map-legend-item" key={item.label}>
                  <span className="map-legend-swatch" style={{ background: item.color }} />
                  {item.label}
                </span>
              ))}
              <span className="small" style={{ marginLeft: "auto" }}>
                Peta GEE tampil penuh tanpa tertutup legenda aplikasi.
              </span>
            </div>
          </>
        ) : (
          <div style={{ padding: 16 }}>
            {impact.loading && <Loading text="Memuat peta skematik..." />}
            {impact.error && <ErrorState message={impact.error} onRetry={impact.reload} />}
            {kecamatan.length > 0 && (
              <MapView
                kecamatan={kecamatan}
                summit={summit}
                krbMin={1}
                radiusKm={impact.data?.radius_km}
                height={480}
              />
            )}
          </div>
        )}

        <p className="small" style={{ margin: "10px 0 0" }}>
          Peta membutuhkan koneksi internet. Bila tidak tampil, buka{" "}
          <a href={GEE_URL} target="_blank" rel="noreferrer">
            WebGIS WASKITA
          </a>{" "}
          di tab baru. Radius pada peta adalah acuan geometris, bukan zona bahaya resmi
          seragam ke segala arah.
        </p>
      </section>

      <section className="card span-4">
        <div className="panel-head">
          <h2>Ringkasan paparan</h2>
          {snap && <span className="small">{fmtDate(snap.as_of)}</span>}
        </div>
        {loading && <Loading text="Memuat ringkasan paparan..." />}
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
              <dt>Penduduk</dt>
              <dd className="small">{snap.population_source}</dd>
              <dt>Terbangun</dt>
              <dd className="small">{snap.built_source}</dd>
              <dt>Pertanian</dt>
              <dd className="small">{snap.agri_source}</dd>
            </dl>
            <p className="small" style={{ marginTop: 8 }}>
              {snap.note}
            </p>
          </>
        )}
      </section>

      <section className="card span-8">
        <div className="panel-head">
          <h2>Layer dan simulasi di dalam peta</h2>
          <button
            className="btn ghost"
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
          >
            {expanded ? "Ringkas" : "Selengkapnya"}
          </button>
        </div>
        <ul className="layer-list">
          {(expanded ? LAYERS : LAYERS.slice(0, 3)).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="small" style={{ marginTop: 8 }}>
          Di dalam peta tersedia pengatur layer, slider radius referensi 1 sampai 25 km,
          dan tombol hitung estimasi penduduk. Panel simulasi di peta bisa ditutup agar
          peta tidak tertutup.
        </p>
      </section>

      <div className="banner fire span-12">
        <strong>Estimasi paparan historis, bukan prediksi korban.</strong> Keputusan
        status dan evakuasi tetap pada ahli Badan Geologi.
      </div>
    </>
  );
}
