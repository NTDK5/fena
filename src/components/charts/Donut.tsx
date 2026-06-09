interface Segment {
  label: string;
  value: number;
  color: string;
}

interface Props {
  segments: Segment[];
  size?: number;
  stroke?: number;
  center?: string;
  sub?: string;
  centerSize?: number;
}

export function Donut({
  segments,
  size = 150,
  stroke = 22,
  center,
  sub,
  centerSize = 24,
}: Props) {
  const r = (size - stroke) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let off = 0;

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
      <circle cx={c} cy={c} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
      {segments.map((s, i) => {
        const len = (s.value / total) * circ;
        const node = (
          <circle
            key={i}
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke={s.color}
            strokeWidth={stroke}
            strokeDasharray={`${len} ${circ - len}`}
            strokeDashoffset={-off}
            transform={`rotate(-90 ${c} ${c})`}
            strokeLinecap="butt"
          />
        );
        off += len;
        return node;
      })}
      {center && (
        <text
          x={c}
          y={c - 2}
          textAnchor="middle"
          fontFamily="var(--display)"
          fontWeight="700"
          fontSize={centerSize}
          fill="var(--ink)"
        >
          {center}
        </text>
      )}
      {sub && (
        <text x={c} y={c + 14} textAnchor="middle" fontSize="10" fill="var(--muted)" fontFamily="var(--mono)">
          {sub}
        </text>
      )}
    </svg>
  );
}
