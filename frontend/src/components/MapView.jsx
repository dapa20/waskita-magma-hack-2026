import { useEffect, useMemo, useRef, useState } from "react";
import { KRB_COLORS } from "../api.js";

const geoCache = new Map();

const GEO_LAYERS = [
  { id: "krb3", label: "KRB III (Bahaya Tinggi)", group: "Zona KRB", color: "#DC2626", url: "/geo/krb3.json", defaultOn: true },
  { id: "krb2", label: "KRB II (Bahaya Menengah)", group: "Zona KRB", color: "#F97316", url: "/geo/krb2.json", defaultOn: true },
  { id: "krb1", label: "KRB I (Bahaya Rendah)", group: "Zona KRB", color: "#FACC15", url: "/geo/krb1.json", defaultOn: true },
  { id: "kecamatan", label: "Batas Kecamatan", group: "Administrasi", color: "#F59E0B", url: "/geo/kecamatan.json", defaultOn: true },
  { id: "desa", label: "Batas Desa", group: "Administrasi", color: "#94A3B8", url: "/geo/desa.json", defaultOn: false },
  { id: "kabupaten", label: "Batas Kabupaten", group: "Administrasi", color: "#06B6D4", url: "/geo/kabupaten.json", defaultOn: false },
  { id: "sungai", label: "Jaringan Sungai", group: "Infrastruktur", color: "#0EA5E9", url: "/geo/sungai.json", defaultOn: true },
  { id: "jalan", label: "Jaringan Jalan OSM", group: "Infrastruktur", color: "#EAB308", url: "/geo/jalan.json", defaultOn: false },
  { id: "permukiman", label: "Poligon Permukiman", group: "Infrastruktur", color: "#D946EF", url: "/geo/permukiman.json", defaultOn: false },
  { id: "bangunan", label: "Titik Bangunan", group: "Infrastruktur", color: "#64748B", url: "/geo/bangunan.json", defaultOn: false },
  { id: "poi_area", label: "POI Area", group: "Fasilitas (POI)", color: "#10B981", url: "/geo/poi_area.json", defaultOn: false },
  { id: "poi", label: "POI Titik", group: "Fasilitas (POI)", color: "#16A34A", url: "/geo/poi.json", defaultOn: false },
];

const GROUPS = ["Zona KRB", "Administrasi", "Infrastruktur", "Fasilitas (POI)"];

function coordsToPath(rings, project) {
  return rings
    .map((ring) =>
      ring
        .map((pt, i) => {
          const [x, y] = project(pt[0], pt[1]);
          return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ") + " Z"
    )
    .join(" ");
}

function lineToPath(coords, project) {
  return coords
    .map((pt, i) => {
      const [x, y] = project(pt[0], pt[1]);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function FeatureGeometry({ feat, project, fill, stroke, strokeWidth, pointRadius, onHover }) {
  const geom = feat.geometry;
  if (!geom) return null;
  const props = feat.properties || {};
  const label = props.WADMKD || props.WADMKC || props.WADMKK || props.name || props.namobj || props.fclass || "";
  const sub = props.fclass || props.WADMKK || props.WADMKC || props.remark || "";

  const handleEnter = () => {
    if (onHover && (label || sub)) {
      onHover({ name: label || sub, sub: label && sub ? sub : "", badge: sub || "Layer" });
    }
  };

  if (geom.type === "Polygon") {
    return (
      <path
        d={coordsToPath(geom.coordinates, project)}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        onMouseEnter={handleEnter}
      />
    );
  }
  if (geom.type === "MultiPolygon") {
    return geom.coordinates.map((poly, idx) => (
      <path
        key={idx}
        d={coordsToPath(poly, project)}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        onMouseEnter={handleEnter}
      />
    ));
  }
  if (geom.type === "LineString") {
    return (
      <path
        d={lineToPath(geom.coordinates, project)}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        onMouseEnter={handleEnter}
      />
    );
  }
  if (geom.type === "MultiLineString") {
    return geom.coordinates.map((line, idx) => (
      <path
        key={idx}
        d={lineToPath(line, project)}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        onMouseEnter={handleEnter}
      />
    ));
  }
  if (geom.type === "Point") {
    const [cx, cy] = project(geom.coordinates[0], geom.coordinates[1]);
    return (
      <circle
        cx={cx}
        cy={cy}
        r={pointRadius}
        fill={stroke}
        opacity={0.85}
        onMouseEnter={handleEnter}
      />
    );
  }
  return null;
}

/**
 * Peta interaktif berbasis GeoJSON lokal Merapi (KRB I/II/III, administrasi,
 * sungai, jalan, permukiman, bangunan, POI) dengan filter layer centang,
 * zoom/pan, cincin radius resmi, dan tooltip interaktif.
 */
export default function MapView({
  kecamatan = [],
  summit,
  krbMin = 2,
  radiusKm = null,
  height = 380,
  compact = false,
}) {
  const [hovered, setHovered] = useState(null);
  const [layersOpen, setLayersOpen] = useState(!compact);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);

  const [enabled, setEnabled] = useState(() => {
    const init = { rings: true, points: true };
    GEO_LAYERS.forEach((l) => {
      init[l.id] = compact ? ["krb1", "krb2", "krb3", "sungai", "kecamatan"].includes(l.id) : l.defaultOn;
    });
    return init;
  });

  const [geoData, setGeoData] = useState({});
  const [loadingIds, setLoadingIds] = useState({});

  useEffect(() => {
    GEO_LAYERS.forEach((layer) => {
      if (!enabled[layer.id]) return;
      if (geoCache.has(layer.id)) {
        if (!geoData[layer.id]) {
          setGeoData((prev) => ({ ...prev, [layer.id]: geoCache.get(layer.id) }));
        }
        return;
      }
      if (loadingIds[layer.id]) return;
      setLoadingIds((prev) => ({ ...prev, [layer.id]: true }));
      fetch(layer.url)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (json) {
            geoCache.set(layer.id, json);
            setGeoData((prev) => ({ ...prev, [layer.id]: json }));
          }
        })
        .catch(() => {})
        .finally(() => {
          setLoadingIds((prev) => ({ ...prev, [layer.id]: false }));
        });
    });
  }, [enabled]);

  const width = 640;
  const center = summit || { lat: -7.5407, lon: 110.4461 };
  const kmPerLat = 111.32;
  const kmPerLon = 111.32 * Math.cos((center.lat * Math.PI) / 180);

  const points = useMemo(
    () =>
      kecamatan.map((item) => ({
        ...item,
        dx: (item.lon - center.lon) * kmPerLon,
        dy: (item.lat - center.lat) * kmPerLat,
      })),
    [kecamatan, center.lat, center.lon, kmPerLon]
  );

  const extent = Math.max(
    radiusKm || 0,
    ...points.map((item) => Math.max(Math.abs(item.dx), Math.abs(item.dy))),
    14
  );
  const halfSpan = extent * 1.15;
  const baseScale = Math.min(width, height) / (2 * halfSpan);
  const scale = baseScale * zoom;

  const cx0 = width / 2 + pan.x;
  const cy0 = height / 2 + pan.y;

  const toX = (dx) => cx0 + dx * scale;
  const toY = (dy) => cy0 - dy * scale;
  const project = (lon, lat) => [
    cx0 + (lon - center.lon) * kmPerLon * scale,
    cy0 - (lat - center.lat) * kmPerLat * scale,
  ];

  const ringStep = 5 * scale < 28 ? 10 : 5;
  const ringValues = [];
  for (let km = ringStep; km <= 25; km += ringStep) ringValues.push(km);

  const affected = points
    .filter((item) => typeof item.krb_level === "number" && item.krb_level >= krbMin)
    .sort((a, b) => (b.population || 0) - (a.population || 0));

  const toggleLayer = (id) => {
    setEnabled((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePointerDown = (e) => {
    if (e.target.closest("button, label, input")) return;
    dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
  };
  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    setPan({
      x: dragRef.current.px + (e.clientX - dragRef.current.x),
      y: dragRef.current.py + (e.clientY - dragRef.current.y),
    });
  };
  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const diag = Math.SQRT1_2;
  const activeCount = GEO_LAYERS.filter((l) => enabled[l.id]).length;

  return (
    <div className="mapview-wrap">
      <div
        className="mapview-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          handlePointerUp();
          setHovered(null);
        }}
      >
        {radiusKm ? (
          <div className="mapview-badge">
            <span className="mapview-badge-dot" />
            Radius {radiusKm} km (rekomendasi resmi)
          </div>
        ) : null}

        {/* Tombol & Panel Filter Layer (seperti GEE Layers) */}
        <div className="mapview-layers-box">
          <button
            type="button"
            className="mapview-layers-btn"
            onClick={() => setLayersOpen((v) => !v)}
            aria-expanded={layersOpen}
          >
            <span>Layers ({activeCount})</span>
            <span>{layersOpen ? "▾" : "▸"}</span>
          </button>

          {layersOpen && (
            <div className="mapview-layers-panel">
              {GROUPS.map((group) => (
                <div key={group} className="mapview-layer-group">
                  <div className="mapview-layer-gtitle">{group}</div>
                  {GEO_LAYERS.filter((l) => l.group === group).map((layer) => (
                    <label key={layer.id} className="mapview-layer-item">
                      <input
                        type="checkbox"
                        checked={Boolean(enabled[layer.id])}
                        onChange={() => toggleLayer(layer.id)}
                      />
                      <span
                        className="mapview-layer-swatch"
                        style={{ background: layer.color }}
                      />
                      <span className="mapview-layer-label">{layer.label}</span>
                      {loadingIds[layer.id] && <span className="small">…</span>}
                    </label>
                  ))}
                </div>
              ))}
              <div className="mapview-layer-group">
                <div className="mapview-layer-gtitle">Acuan Peta</div>
                <label className="mapview-layer-item">
                  <input
                    type="checkbox"
                    checked={Boolean(enabled.rings)}
                    onChange={() => toggleLayer("rings")}
                  />
                  <span className="mapview-layer-swatch" style={{ background: "#94A3B8" }} />
                  <span className="mapview-layer-label">Cincin Jarak (km)</span>
                </label>
                <label className="mapview-layer-item">
                  <input
                    type="checkbox"
                    checked={Boolean(enabled.points)}
                    onChange={() => toggleLayer("points")}
                  />
                  <span className="mapview-layer-swatch" style={{ background: "#0E2442" }} />
                  <span className="mapview-layer-label">Pusat Kecamatan MAGMA</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Kontrol Zoom & Reset */}
        <div className="mapview-zoom">
          <button
            type="button"
            title="Perbesar"
            aria-label="Perbesar peta"
            onClick={() => setZoom((z) => Math.min(4, +(z * 1.35).toFixed(2)))}
          >
            +
          </button>
          <button
            type="button"
            title="Perkecil"
            aria-label="Perkecil peta"
            onClick={() => setZoom((z) => Math.max(0.7, +(z / 1.35).toFixed(2)))}
          >
            −
          </button>
          <button
            type="button"
            title="Reset posisi"
            aria-label="Reset posisi peta"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
          >
            ⌖
          </button>
        </div>

        {hovered && (
          <div className="mapview-tooltip" role="status">
            <div className="mapview-tooltip-head">
              <strong>{hovered.name}</strong>
              {hovered.badge && (
                <span
                  className="stat-badge"
                  style={{
                    background: hovered.badgeColor ? `${hovered.badgeColor}22` : "#f1f5f9",
                    color: hovered.badgeColor || "#475569",
                  }}
                >
                  {hovered.badge}
                </span>
              )}
            </div>
            {hovered.sub && <div className="small">{hovered.sub}</div>}
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          role="img"
          aria-label="Peta interaktif zona rawan bencana, administrasi, dan infrastruktur Merapi"
          className="mapview-svg"
          style={{ cursor: dragRef.current ? "grabbing" : "grab" }}
        >
          <defs>
            <pattern id="mapgrid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M32 0H0V32" fill="none" stroke="#e2e8f0" strokeWidth="0.65" />
            </pattern>
            <radialGradient id="terrainGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#f1f5f9" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#f8fafc" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="hazardWash" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0.03" />
            </radialGradient>
          </defs>

          <rect width={width} height={height} fill="#f8fafc" />
          <rect width={width} height={height} fill="url(#mapgrid)" opacity="0.6" />
          <rect width={width} height={height} fill="url(#terrainGlow)" />

          {/* Batas Administrasi */}
          {enabled.kabupaten &&
            geoData.kabupaten?.features?.map((f, i) => (
              <FeatureGeometry
                key={`kab-${i}`}
                feat={f}
                project={project}
                fill="rgba(6, 182, 212, 0.04)"
                stroke="#06B6D4"
                strokeWidth={1.3}
                onHover={(info) => setHovered({ ...info, badge: "Kabupaten" })}
              />
            ))}
          {enabled.kecamatan &&
            geoData.kecamatan?.features?.map((f, i) => (
              <FeatureGeometry
                key={`kec-${i}`}
                feat={f}
                project={project}
                fill="rgba(245, 158, 11, 0.03)"
                stroke="#D97706"
                strokeWidth={0.8}
                onHover={(info) => setHovered({ ...info, badge: "Kecamatan" })}
              />
            ))}
          {enabled.desa &&
            geoData.desa?.features?.map((f, i) => (
              <FeatureGeometry
                key={`desa-${i}`}
                feat={f}
                project={project}
                fill="none"
                stroke="#94A3B8"
                strokeWidth={0.55}
                onHover={(info) => setHovered({ ...info, badge: "Desa" })}
              />
            ))}

          {/* Poligon KRB Asli (I > II > III) */}
          {enabled.krb1 &&
            geoData.krb1?.features?.map((f, i) => (
              <FeatureGeometry
                key={`krb1-${i}`}
                feat={f}
                project={project}
                fill="rgba(250, 204, 21, 0.28)"
                stroke="#EAB308"
                strokeWidth={1.4}
                onHover={() =>
                  setHovered({ name: "Kawasan Rawan Bencana I", sub: "Potensi lahar & aliran abu", badge: "KRB I", badgeColor: "#CA8A04" })
                }
              />
            ))}
          {enabled.krb2 &&
            geoData.krb2?.features?.map((f, i) => (
              <FeatureGeometry
                key={`krb2-${i}`}
                feat={f}
                project={project}
                fill="rgba(249, 115, 22, 0.34)"
                stroke="#EA580C"
                strokeWidth={1.5}
                onHover={() =>
                  setHovered({ name: "Kawasan Rawan Bencana II", sub: "Aliran piroklastik, lahar & lontaran", badge: "KRB II", badgeColor: "#EA580C" })
                }
              />
            ))}
          {enabled.krb3 &&
            geoData.krb3?.features?.map((f, i) => (
              <FeatureGeometry
                key={`krb3-${i}`}
                feat={f}
                project={project}
                fill="rgba(220, 38, 38, 0.4)"
                stroke="#DC2626"
                strokeWidth={1.7}
                onHover={() =>
                  setHovered({ name: "Kawasan Rawan Bencana III", sub: "Zona bahaya tinggi / sering terlanda", badge: "KRB III", badgeColor: "#DC2626" })
                }
              />
            ))}

          {/* Infrastruktur: Permukiman, Sungai, Jalan, POI, Bangunan */}
          {enabled.permukiman &&
            geoData.permukiman?.features?.map((f, i) => (
              <FeatureGeometry
                key={`perm-${i}`}
                feat={f}
                project={project}
                fill="rgba(217, 70, 239, 0.35)"
                stroke="#C026D3"
                strokeWidth={0.6}
              />
            ))}
          {enabled.sungai &&
            geoData.sungai?.features?.map((f, i) => (
              <FeatureGeometry
                key={`sungai-${i}`}
                feat={f}
                project={project}
                fill="none"
                stroke="#0EA5E9"
                strokeWidth={1.1}
                onHover={(info) => setHovered({ ...info, badge: "Sungai", badgeColor: "#0284C7" })}
              />
            ))}
          {enabled.jalan &&
            geoData.jalan?.features?.map((f, i) => (
              <FeatureGeometry
                key={`jalan-${i}`}
                feat={f}
                project={project}
                fill="none"
                stroke="#CA8A04"
                strokeWidth={0.85}
                onHover={(info) => setHovered({ ...info, badge: "Jalan", badgeColor: "#A16207" })}
              />
            ))}
          {enabled.poi_area &&
            geoData.poi_area?.features?.map((f, i) => (
              <FeatureGeometry
                key={`poia-${i}`}
                feat={f}
                project={project}
                fill="rgba(16, 185, 129, 0.3)"
                stroke="#059669"
                strokeWidth={0.8}
                onHover={(info) => setHovered({ ...info, badge: "POI Area", badgeColor: "#059669" })}
              />
            ))}
          {enabled.bangunan &&
            geoData.bangunan?.features?.map((f, i) => (
              <FeatureGeometry
                key={`bgn-${i}`}
                feat={f}
                project={project}
                stroke="#475569"
                pointRadius={1.6}
              />
            ))}
          {enabled.poi &&
            geoData.poi?.features?.map((f, i) => (
              <FeatureGeometry
                key={`poi-${i}`}
                feat={f}
                project={project}
                stroke="#16A34A"
                pointRadius={2.4}
                onHover={(info) => setHovered({ ...info, badge: "POI", badgeColor: "#15803D" })}
              />
            ))}

          {/* Cincin jarak konsentris */}
          {enabled.rings &&
            ringValues.map((km) => {
              const rPx = km * scale;
              const lx = cx0 + rPx * diag;
              const ly = cy0 - rPx * diag;
              return (
                <g key={km}>
                  <circle
                    cx={cx0}
                    cy={cy0}
                    r={rPx}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="0.9"
                    strokeDasharray="3 5"
                    opacity="0.55"
                  />
                  {ly > 22 && lx < width - 36 && (
                    <text
                      x={lx + 4}
                      y={ly - 4}
                      fontSize="10"
                      fontWeight="500"
                      fill="#64748b"
                      stroke="#f8fafc"
                      strokeWidth="3.5"
                      paintOrder="stroke"
                    >
                      {km} km
                    </text>
                  )}
                </g>
              );
            })}

          {/* Radius rekomendasi resmi */}
          {radiusKm ? (
            <circle
              cx={cx0}
              cy={cy0}
              r={radiusKm * scale}
              fill="url(#hazardWash)"
              stroke="#dc2626"
              strokeWidth="1.8"
              strokeDasharray="6 4"
            />
          ) : null}

          {/* Titik pusat kecamatan MAGMA */}
          {enabled.points &&
            points.map((item) => {
              const level = typeof item.krb_level === "number" ? item.krb_level : 0;
              const color = KRB_COLORS[level] || "#94a3b8";
              const isAffected = level >= krbMin;
              const isHover = hovered && hovered.name === item.name;
              const r = 4.2 + Math.sqrt((item.population || 0) / 4500);
              const cx = toX(item.dx);
              const cy = toY(item.dy);
              return (
                <g
                  key={item.id || item.name}
                  opacity={isHover ? 1 : isAffected ? 0.95 : 0.6}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() =>
                    setHovered({
                      name: item.name,
                      sub: `${item.distance_km} km dari puncak · ${(item.population || 0).toLocaleString("id-ID")} jiwa`,
                      badge: level ? `KRB ${level}` : "Luar KRB",
                      badgeColor: level ? KRB_COLORS[level] : "#64748b",
                    })
                  }
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHover ? r + 1.5 : r}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  {(isHover || (isAffected && !compact)) && (
                    <text
                      x={cx + r + 5}
                      y={cy + 3.5}
                      fontSize="10.5"
                      fontWeight={isHover ? "600" : "500"}
                      fill="#0f172a"
                      stroke="#ffffff"
                      strokeWidth="3.2"
                      paintOrder="stroke"
                    >
                      {item.name}
                    </text>
                  )}
                </g>
              );
            })}

          {/* Penanda Puncak */}
          <g>
            <circle cx={cx0} cy={cy0} r="13" fill="#0e2442" opacity="0.14" />
            <circle cx={cx0} cy={cy0} r="6.5" fill="#0e2442" stroke="#ffffff" strokeWidth="2.2" />
            <text
              x={cx0}
              y={cy0 + 19}
              fontSize="10.5"
              textAnchor="middle"
              fill="#0e2442"
              fontWeight="700"
              letterSpacing="0.06em"
              stroke="#ffffff"
              strokeWidth="3.5"
              paintOrder="stroke"
            >
              PUNCAK
            </text>
          </g>

          {/* Skala 5 km */}
          <g transform={`translate(16, ${height - 18})`}>
            <rect
              x="-6"
              y="-12"
              width={Math.max(66, 5 * scale + 44)}
              height="20"
              rx="6"
              fill="rgba(255,255,255,0.9)"
              stroke="#e2e8f0"
              strokeWidth="0.8"
            />
            <line x1="0" y1="0" x2={5 * scale} y2="0" stroke="#0f172a" strokeWidth="2" />
            <line x1="0" y1="-3.5" x2="0" y2="3.5" stroke="#0f172a" strokeWidth="2" />
            <line x1={5 * scale} y1="-3.5" x2={5 * scale} y2="3.5" stroke="#0f172a" strokeWidth="2" />
            <text x={5 * scale + 6} y="3.5" fontSize="10.5" fontWeight="500" fill="#475569">
              5 km
            </text>
          </g>
        </svg>
      </div>

      <div className="mapview-legend small">
        <span className="mapview-legend-item">
          <span className="mapview-dot" style={{ background: KRB_COLORS[3] }} />
          KRB III
        </span>
        <span className="mapview-legend-item">
          <span className="mapview-dot" style={{ background: KRB_COLORS[2] }} />
          KRB II
        </span>
        <span className="mapview-legend-item">
          <span className="mapview-dot" style={{ background: KRB_COLORS[1] }} />
          KRB I
        </span>
        {!compact && (
          <span style={{ color: "var(--muted)" }}>
            Geser peta, zoom (+/-), atau centang layer di kanan atas.
          </span>
        )}
      </div>

      {!compact && affected.length > 0 && (
        <div className="small" style={{ marginTop: 4 }}>
          Zona aktif: {affected.map((item) => item.name).join(", ")}
        </div>
      )}
    </div>
  );
}
