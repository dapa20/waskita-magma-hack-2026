/**
 * Grafik garis multivariat untuk tumpang tindih kondisi kini vs analog historis.
 * `series`: [{ label, values: number[], color, width, dashed }]
 * Sumbu Y = skor ternormalisasi (z-score); sumbu X = posisi hari dalam jendela.
 */
export default function LineChart({ series, height = 250, xLabel = "hari dalam jendela", yLabel = "z-score" }) {
  const width = 720;
  const pad = { top: 16, right: 16, bottom: 46, left: 52 };

  const all = series.flatMap((item) => item.values);
  if (all.length === 0) {
    return <div className="skeleton">Belum ada data.</div>;
  }

  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const maxLen = Math.max(...series.map((item) => item.values.length));

  const toPath = (values) =>
    values
      .map((value, index) => {
        const x = pad.left + (innerW * index) / Math.max(1, maxLen - 1);
        const y = pad.top + innerH * (1 - (value - min) / span);
        return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  const yTicks = [max, min + span / 2, min];
  const xTicks = [0, Math.floor((maxLen - 1) / 2), maxLen - 1].filter(
    (value, index, arr) => arr.indexOf(value) === index && value >= 0
  );

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img" aria-label={`Grafik garis: ${yLabel}`}>
        {yTicks.map((value, index) => {
          const y = pad.top + innerH * (index / (yTicks.length - 1));
          return (
            <g key={`y-${index}`}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="var(--line)" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="11.5" fill="var(--muted)">
                {value.toFixed(1)}
              </text>
            </g>
          );
        })}

        {xTicks.map((value) => {
          const x = pad.left + (innerW * value) / Math.max(1, maxLen - 1);
          return (
            <text
              key={`x-${value}`}
              x={x}
              y={height - pad.bottom + 18}
              textAnchor="middle"
              fontSize="11.5"
              fill="var(--muted)"
            >
              {value + 1}
            </text>
          );
        })}

        <text x={width / 2} y={height - 8} textAnchor="middle" fontSize="11.5" fill="var(--muted)">
          {xLabel}
        </text>
        <text
          x={14}
          y={pad.top + innerH / 2}
          textAnchor="middle"
          fontSize="11.5"
          fill="var(--muted)"
          transform={`rotate(-90 14 ${pad.top + innerH / 2})`}
        >
          {yLabel}
        </text>

        {series
          .filter((item) => item.dashed)
          .map((item, index) => (
            <path
              key={`bg-${index}`}
              d={toPath(item.values)}
              fill="none"
              stroke={item.color}
              strokeWidth={item.width || 1.6}
              opacity="0.8"
              strokeDasharray={item.dash || "5 4"}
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
              strokeWidth={item.width || 2.8}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
      </svg>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 8 }}>
        {series.map((item) => (
          <span key={item.label} className="small" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                width: 18,
                height: 0,
                borderTop: `${item.dashed ? 2 : 3}px ${item.dashed ? "dashed" : "solid"} ${item.color}`,
                display: "inline-block",
              }}
            />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
