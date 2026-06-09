import { useId } from "react";

interface Props {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
}

export function Sparkline({ data, width = 120, height = 34, color = "var(--ember)" }: Props) {
  if (!data || data.length < 2) {
    return <div style={{ height }} />;
  }
  const pad = 2;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const rng = max - min || 1;
  const step = (width - pad * 2) / (data.length - 1);
  const pts = data.map((d, i) => [
    pad + i * step,
    height - pad - ((d - min) / rng) * (height - pad * 2),
  ]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = `${d}L${pts[pts.length - 1][0].toFixed(1)} ${height} L${pts[0][0].toFixed(1)} ${height} Z`;
  const gid = useId().replace(/:/g, "");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".22" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
