import { useState } from "react";

/**
 * Grafik batang bertumpuk per jenis gempa. SVG murni (tanpa dependensi chart).
 * `rows`: [{ date, total, by_type: {nama: jumlah}, complete }]
 */
export default function StackedBarChart({ rows, types, height = 240, playedIndex = null }) {
  const [tip, setTip] = useState(null);
  const width = 960;
  const pad = { top: 16, right: 14, bottom: 34, left: 40 };

  if (!rows || rows.length === 0) {
    return <div className="skeleton">Belum ada data untuk ditampilkan.</div>;
  }

  const palette = [
    "#415831", "#DF341E", "#669E7C", "#A98585", "#8A6D3B",
    "#4A7C9E", "#7A5AF8", "#B2B0B4", "#C2477A", "#5E6659",
    "#2E7D6B", "#9A6B1A", "#6B4C9A",
  ];
  const ordered = [...types].sort((a, b) => {
    const sum = (key) => rows.reduce((acc, row) => acc + (row.by_type[key] || 0), 0);
    return sum(b) - sum(a);
  });
  const colorOf = (name) => palette[ordered.indexOf(name) % palette.length];

  const maxTotal = Math.max(...rows.map((row) => row.total), 1);
  const niceMax = Math.max(10, Math.ceil(maxTotal / 10) * 10);
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const slot = innerW / rows.length;
  const barW = Math.min(slot * 0.64, 30);

  const gridLines = [];
  for (let i = 0; i <= 4; i += 1) {
    const y = pad.top + innerH * (1 - i / 4);
    gridLines.push(
      <g key={i}>
        <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="var(--line)" strokeWidth="1" />
        <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="11.5" fill="var(--muted)">
          {Math.round((niceMax * i) / 4)}
        </text>
      </g>
    );
  }

  const labelEvery = Math.ceil(rows.length / 14);

  return (
    <div style={{ position: "relative", overflowX: "auto" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label="Grafik kegempaan harian per jenis gempa"
      >
        {gridLines}
        {rows.map((row, index) => {
          const cx = pad.left + slot * index + slot / 2;
          let acc = 0;
          const segments = [];
          for (const name of ordered) {
            const value = row.by_type[name] || 0;
            if (!value) continue;
            const h = innerH * (value / niceMax);
            const y = pad.top + innerH - innerH * ((acc + value) / niceMax);
            segments.push(
              <rect
                key={name}
                x={cx - barW / 2}
                y={y}
                width={barW}
                height={h}
                fill={colorOf(name)}
                onMouseEnter={(event) =>
                  setTip({
                    x: event.clientX,
                    y: event.clientY,
                    text: `${row.date} · ${name}: ${value}`,
                  })
                }
                onMouseLeave={() => setTip(null)}
              />
            );
            acc += value;
          }
          const showLabel = index % labelEvery === 0 || index === rows.length - 1;
          const played = playedIndex === null || index <= playedIndex;
          return (
            <g key={row.date} opacity={played ? 1 : 0.25}>
              {segments}
              {showLabel && (
                <text x={cx} y={height - 14} textAnchor="middle" fontSize="11" fill="var(--muted)">
                  {row.date.slice(8, 10)}/{row.date.slice(5, 7)}
                </text>
              )}
              {!row.complete && (
                <circle cx={cx} cy={pad.top + 5} r="3" fill="#DF341E">
                  <title>Laporan hari ini belum lengkap 24 jam</title>
                </circle>
              )}
            </g>
          );
        })}
      </svg>
      {tip && (
        <div className="chart-tip" style={{ left: tip.x, top: tip.y }}>
          {tip.text}
        </div>
      )}
      <div className="small" style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 6 }}>
        {ordered.slice(0, 8).map((name) => (
          <span key={name} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: colorOf(name) }} />
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
