import { useState } from "react";
import { KRB_COLORS } from "../api.js";

/**
 * Peta skematik interaktif (SVG, tanpa tile eksternal) untuk radius & zona KRB.
 * Menampilkan pusat kecamatan, cincin jarak, dan radius resmi dari rekomendasi
 * dengan permukaan radar topografi modern, label anti-tumpuk, dan tooltip interaktif.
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
  const width = 640;
  const center = summit || { lat: -7.5407, lon: 110.4461 };

  const kmPerLat = 111.32;
  const kmPerLon = 111.32 * Math.cos((center.lat * Math.PI) / 180);

  const points = kecamatan.map((item) => ({
    ...item,
    dx: (item.lon - center.lon) * kmPerLon,
    dy: (item.lat - center.lat) * kmPerLat,
  }));

  const extent = Math.max(
    radiusKm || 0,
    ...points.map((item) => Math.max(Math.abs(item.dx), Math.abs(item.dy))),
    8
  );
  const halfSpan = extent * 1.22;
  const scale = Math.min(width, height) / (2 * halfSpan);

  const toX = (dx) => width / 2 + dx * scale;
  const toY = (dy) => height / 2 - dy * scale;

  const ringStep = 5 * scale < 28 ? 10 : 5;
  const ringValues = [];
  for (let km = ringStep; km <= halfSpan; km += ringStep) ringValues.push(km);

  const affected = points
    .filter((item) => typeof item.krb_level === "number" && item.krb_level >= krbMin)
    .sort((a, b) => (b.population || 0) - (a.population || 0));

  const diag = Math.SQRT1_2;

  return (
    <div className="mapview-wrap">
      <div className="mapview-stage">
        {radiusKm ? (
          <div className="mapview-badge">
            <span className="mapview-badge-dot" />
            Radius {radiusKm} km (rekomendasi resmi)
          </div>
        ) : null}

        {hovered && (
          <div className="mapview-tooltip" role="status">
            <div className="mapview-tooltip-head">
              <strong>{hovered.name}</strong>
              <span
                className="stat-badge"
                style={{
                  background: hovered.krb_level ? `${KRB_COLORS[hovered.krb_level]}22` : "#f1f5f9",
                  color: hovered.krb_level ? KRB_COLORS[hovered.krb_level] : "#475569",
                }}
              >
                {hovered.krb_level ? `KRB ${hovered.krb_level}` : "Luar KRB"}
              </span>
            </div>
            <div className="small">
              {hovered.distance_km} km dari puncak ·{" "}
              {(hovered.population || 0).toLocaleString("id-ID")} jiwa
            </div>
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          role="img"
          aria-label="Peta skematik zona rawan bencana dan jarak kecamatan"
          className="mapview-svg"
          onMouseLeave={() => setHovered(null)}
        >
          <defs>
            <pattern id="mapgrid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M32 0H0V32" fill="none" stroke="#e2e8f0" strokeWidth="0.65" />
            </pattern>
            <radialGradient id="terrainGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.65" />
              <stop offset="45%" stopColor="#f1f5f9" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#f8fafc" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="hazardWash" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0.04" />
            </radialGradient>
          </defs>

          <rect width={width} height={height} fill="#f8fafc" />
          <rect width={width} height={height} fill="url(#mapgrid)" opacity="0.6" />
          <rect width={width} height={height} fill="url(#terrainGlow)" />

          {/* Garis sumbu arah mata angin halus */}
          <line x1={width / 2} y1={16} x2={width / 2} y2={height - 16} stroke="#cbd5e1" strokeWidth="0.7" strokeDasharray="3 5" opacity="0.6" />
          <line x1={24} y1={height / 2} x2={width - 24} y2={height / 2} stroke="#cbd5e1" strokeWidth="0.7" strokeDasharray="3 5" opacity="0.6" />

          {/* Cincin jarak konsentris */}
          {ringValues.map((km) => {
            const rPx = km * scale;
            const lx = width / 2 + rPx * diag;
            const ly = height / 2 - rPx * diag;
            return (
              <g key={km}>
                <circle
                  cx={width / 2}
                  cy={height / 2}
                  r={rPx}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="0.9"
                  strokeDasharray="3 5"
                  opacity="0.48"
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
              cx={width / 2}
              cy={height / 2}
              r={radiusKm * scale}
              fill="url(#hazardWash)"
              stroke="#dc2626"
              strokeWidth="1.8"
              strokeDasharray="6 4"
            />
          ) : null}

          {/* Titik pusat kecamatan */}
          {points.map((item) => {
            const level = typeof item.krb_level === "number" ? item.krb_level : 0;
            const color = KRB_COLORS[level] || "#94a3b8";
            const isAffected = level >= krbMin;
            const isHover = hovered && (hovered.id || hovered.name) === (item.id || item.name);
            const r = 4.5 + Math.sqrt((item.population || 0) / 4200);
            const cx = toX(item.dx);
            const cy = toY(item.dy);
            return (
              <g
                key={item.id || item.name}
                opacity={isHover ? 1 : isAffected ? 0.95 : 0.52}
                style={{ cursor: "pointer", transition: "opacity 0.15s ease" }}
                onMouseEnter={() => setHovered(item)}
                onClick={() => setHovered(item)}
              >
                {isHover && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r + 5}
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    opacity="0.45"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHover ? r + 1.5 : r}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth="1.6"
                >
                  <title>
                    {item.name} · KRB {level || "-"} · {item.distance_km} km dari puncak ·{" "}
                    {(item.population || 0).toLocaleString("id-ID")} jiwa
                  </title>
                </circle>
                {(isHover || (isAffected && !compact)) && (
                  <text
                    x={cx + r + 5}
                    y={cy + 3.5}
                    fontSize="11"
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
            <circle cx={width / 2} cy={height / 2} r="13" fill="#0e2442" opacity="0.12" />
            <circle cx={width / 2} cy={height / 2} r="6.5" fill="#0e2442" stroke="#ffffff" strokeWidth="2.2" />
            <text
              x={width / 2}
              y={height / 2 + 19}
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

          {/* Kompas Utara */}
          <g transform={`translate(${width - 28}, 26)`}>
            <circle cx="0" cy="0" r="14" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
            <path d="M0,-8 L4,4 L0,1.5 L-4,4 Z" fill="#0e2442" />
            <text x="0" y="11" fontSize="7.5" fontWeight="700" textAnchor="middle" fill="#64748b">
              U
            </text>
          </g>

          {/* Skala 5 km */}
          <g transform={`translate(16, ${height - 18})`}>
            <rect x="-6" y="-12" width={Math.max(66, 5 * scale + 44)} height="20" rx="6" fill="rgba(255,255,255,0.88)" stroke="#e2e8f0" strokeWidth="0.8" />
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
          <span className="mapview-legend-item">
            <span className="mapview-dot" style={{ background: "#94a3b8" }} />
            Luar KRB
          </span>
        )}
        {!compact && (
          <span style={{ color: "var(--muted)" }}>
            Arahkan kursor ke titik kecamatan untuk detail penduduk & jarak.
          </span>
        )}
      </div>

      {!compact && affected.length > 0 && (
        <div className="small" style={{ marginTop: 6 }}>
          Zona aktif: {affected.map((item) => item.name).join(", ")}
        </div>
      )}
    </div>
  );
}
