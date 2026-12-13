import { KRB_COLORS } from "../api.js";

/**
 * Peta skematik (SVG, tanpa tile eksternal) untuk radius & zona KRB.
 * Menampilkan pusat kecamatan, cincin jarak, dan radius resmi dari rekomendasi.
 * Bukan basemap topografi: hanya proyeksi datar untuk membaca jarak relatif.
 */
export default function MapView({
  kecamatan = [],
  summit,
  krbMin = 2,
  radiusKm = null,
  height = 380,
  compact = false,
}) {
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
  const halfSpan = extent * 1.18;
  const scale = Math.min(width, height) / (2 * halfSpan);

  const toX = (dx) => width / 2 + dx * scale;
  const toY = (dy) => height / 2 - dy * scale;

  const ringValues = [];
  for (let km = 5; km <= halfSpan; km += 5) ringValues.push(km);

  const affected = points
    .filter((item) => typeof item.krb_level === "number" && item.krb_level >= krbMin)
    .sort((a, b) => (b.population || 0) - (a.population || 0));

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label="Peta skematik zona rawan bencana dan jarak kecamatan"
        style={{ background: "var(--bg)", borderRadius: 12, border: "1px solid var(--line)" }}
      >
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="var(--line)" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width={width} height={height} fill="url(#grid)" opacity="0.55" />

        {ringValues.map((km) => (
          <g key={km}>
            <circle
              cx={width / 2}
              cy={height / 2}
              r={km * scale}
              fill="none"
              stroke="var(--muted)"
              strokeWidth="0.8"
              strokeDasharray="2 5"
              opacity="0.45"
            />
            <text
              x={width / 2 + km * scale}
              y={height / 2 - 4}
              fontSize="11"
              fill="var(--muted)"
              textAnchor="end"
            >
              {km} km
            </text>
          </g>
        ))}

        {radiusKm ? (
          <g>
            <circle
              cx={width / 2}
              cy={height / 2}
              r={radiusKm * scale}
              fill="rgba(223,52,30,0.09)"
              stroke="#DF341E"
              strokeWidth="1.8"
              strokeDasharray="6 4"
            />
            <text
              x={width / 2}
              y={toY(radiusKm * 0.72)}
              fontSize="12"
              fill="#DF341E"
              textAnchor="middle"
              fontWeight="600"
            >
              radius {radiusKm} km (rekomendasi resmi)
            </text>
          </g>
        ) : null}

        {points.map((item) => {
          const level = typeof item.krb_level === "number" ? item.krb_level : 0;
          const color = KRB_COLORS[level] || "#8A94A6";
          const isAffected = level >= krbMin;
          const r = 4 + Math.sqrt((item.population || 0) / 4000);
          return (
            <g key={item.id || item.name} opacity={isAffected ? 1 : 0.45}>
              <circle
                cx={toX(item.dx)}
                cy={toY(item.dy)}
                r={r}
                fill={color}
                stroke="var(--card)"
                strokeWidth="1.4"
              >
                <title>
                  {item.name} · KRB {level || "-"} · {item.distance_km} km dari puncak ·{" "}
                  {(item.population || 0).toLocaleString("id-ID")} jiwa
                </title>
              </circle>
              {isAffected && !compact && (
                <text
                  x={toX(item.dx) + r + 3}
                  y={toY(item.dy) + 3.5}
                  fontSize="11"
                  fill="var(--ink)"
                >
                  {item.name}
                </text>
              )}
            </g>
          );
        })}

        <g>
          <circle cx={width / 2} cy={height / 2} r="7" fill="var(--ink)" stroke="var(--card)" strokeWidth="2" />
          <text x={width / 2} y={height / 2 - 12} fontSize="11" textAnchor="middle" fill="var(--ink)" fontWeight="600">
            PUNCAK
          </text>
        </g>

        <g transform={`translate(${width - 44}, 26)`}>
          <path d="M0,-14 L6,6 L0,2 L-6,6 Z" fill="var(--ink)" />
          <text x="0" y="18" fontSize="11" textAnchor="middle" fill="var(--muted)">
            U
          </text>
        </g>

        <g transform={`translate(18, ${height - 22})`}>
          <line x1="0" y1="0" x2={5 * scale} y2="0" stroke="var(--ink)" strokeWidth="2" />
          <line x1="0" y1="-4" x2="0" y2="4" stroke="var(--ink)" strokeWidth="2" />
          <line x1={5 * scale} y1="-4" x2={5 * scale} y2="4" stroke="var(--ink)" strokeWidth="2" />
          <text x={5 * scale + 6} y="3.5" fontSize="11" fill="var(--muted)">
            5 km
          </text>
        </g>
      </svg>

      <div
        className="small"
        style={{ display: "flex", gap: compact ? 10 : 14, flexWrap: "wrap", marginTop: 8 }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 9, height: 9, borderRadius: 9, background: KRB_COLORS[3] }} />
          KRB III
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 9, height: 9, borderRadius: 9, background: KRB_COLORS[2] }} />
          KRB II
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 9, height: 9, borderRadius: 9, background: KRB_COLORS[1] }} />
          KRB I
        </span>
        {!compact && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 9, height: 9, borderRadius: 9, background: "#8A94A6" }} />
            luar KRB
          </span>
        )}
        {!compact && (
          <span>Ukuran titik mengikuti jumlah penduduk. Peta skematik, bukan basemap topografi.</span>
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
