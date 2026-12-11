/**
 * Grafik garis multivariat untuk tumpang tindih kondisi kini vs analog historis.
 * `series`: [{ label, values: number[], color, width, dashed }]
 */
export default function LineChart({ series, height = 230 }) {
  const width = 720;
  const pad = { top: 14, right: 14, bottom: 26, left: 40 };

  const all = series.flatMap((item) => item.values);
  if (all.length === 0) {
    return <div className="skeleton">Belum ada data.</div>;
  }

  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const toPath = (values) =>
    values
      .map((value, index) => {
        const x = pad.left + (innerW * index) / Math.max(1, values.length - 1);
        const y = pad.top + innerH * (1 - (value - min) / span);
        return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img">
      {[0, 0.5, 1].map((fraction) => {
        const y = pad.top + innerH * fraction;
        return (
          <line
            key={fraction}
            x1={pad.left}
            y1={y}
            x2={width - pad.right}
            y2={y}
            stroke="var(--line)"
          />
        );
      })}
      <line
        x1={pad.left}
        y1={pad.top + innerH / 2}
        x2={width - pad.right}
        y2={pad.top + innerH / 2}
        stroke="var(--muted)"
        strokeDasharray="3 4"
        opacity="0.5"
      />
      {series
        .filter((item) => item.dashed)
        .map((item, index) => (
          <path
            key={`bg-${index}`}
            d={toPath(item.values)}
            fill="none"
            stroke={item.color}
            strokeWidth={item.width || 1.4}
            opacity="0.75"
            strokeDasharray={item.dash || "4 3"}
          />
        ))}
      {series
        .filter((item) => !item.dashed)
        .map((item, index) => (
          <path
            key={`fg-${index}`}
            d={toPath(item.values)}
            fill="none"
            stroke={item.color}
            strokeWidth={item.width || 2.6}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
      <text x={pad.left - 8} y={pad.top + 6} textAnchor="end" fontSize="10" fill="var(--muted)">
        tinggi
      </text>
      <text x={pad.left - 8} y={pad.top + innerH} textAnchor="end" fontSize="10" fill="var(--muted)">
        rendah
      </text>
    </svg>
  );
}
