import { useId } from "react";

interface LineSeries {
  color: string;
  data: number[];
}

/** Multi-line area chart — ports the Analytics main chart. */
export function MultiLine({ series, height = 260 }: { series: LineSeries[]; height?: number }) {
  const W = 720;
  const H = height;
  const P = { l: 34, r: 14, t: 14, b: 24 };
  const ids = useId().replace(/:/g, "");

  const valid = series.filter((s) => s.data.length > 0);
  if (!valid.length) return <div style={{ height }} />;
  const all = valid.flatMap((s) => s.data);
  const max = Math.max(...all, 1) * 1.1;
  const min = 0;
  const n = Math.max(...valid.map((s) => s.data.length));
  const sx = (W - P.l - P.r) / Math.max(1, n - 1);
  const sy = (H - P.t - P.b) / (max - min || 1);
  const X = (i: number) => P.l + i * sx;
  const Y = (v: number) => H - P.b - (v - min) * sy;

  const gridlines = [];
  for (let i = 0; i <= 4; i++) {
    const y = P.t + ((H - P.t - P.b) * i) / 4;
    const val = Math.round(max - (max / 4) * i);
    gridlines.push(
      <g key={i}>
        <line x1={P.l} y1={y} x2={W - P.r} y2={y} stroke="var(--border)" strokeWidth="1" />
        <text x={P.l - 8} y={y + 3} textAnchor="end" fontSize="9" fill="var(--faint)" fontFamily="var(--mono)">
          {val}
        </text>
      </g>
    );
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ overflow: "visible" }}>
      {gridlines}
      {valid.map((s, si) => {
        const line = s.data.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(" ");
        const area = `${line}L${X(s.data.length - 1)} ${H - P.b} L${X(0)} ${H - P.b} Z`;
        const gid = `${ids}-${si}`;
        return (
          <g key={si}>
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={s.color} stopOpacity=".16" />
                <stop offset="1" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${gid})`} />
            <path d={line} fill="none" stroke={s.color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={X(s.data.length - 1)} cy={Y(s.data[s.data.length - 1])} r="3.5" fill={s.color} />
          </g>
        );
      })}
    </svg>
  );
}
