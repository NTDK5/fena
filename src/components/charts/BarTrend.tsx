interface DualSeries {
  primary: number[];
  secondary?: number[];
  labels?: string[];
  primaryColor?: string;
  secondaryColor?: string;
  height?: number;
}

/** Grouped bar trend — ports the Overview dual-series chart. */
export function BarTrend({
  primary,
  secondary,
  labels,
  primaryColor = "var(--ember)",
  secondaryColor = "var(--moss)",
  height = 150,
}: DualSeries) {
  const pMax = Math.max(...primary, 1);
  const sMax = Math.max(...(secondary ?? [1]), 1);

  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 7, height }}>
      {primary.map((v, i) => {
        const vh = Math.max(2, (v / pMax) * (height - 26));
        const sh = secondary ? Math.max(2, (secondary[i] / sMax) * (height - 26)) : 0;
        return (
          <div
            key={i}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 5,
              height: "100%",
              justifyContent: "flex-end",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: height - 22 }}>
              <div
                title={`${v}`}
                style={{ width: 9, height: vh, borderRadius: "4px 4px 2px 2px", background: primaryColor }}
              />
              {secondary && (
                <div
                  title={`${secondary[i]}`}
                  style={{ width: 9, height: sh, borderRadius: "4px 4px 2px 2px", background: secondaryColor }}
                />
              )}
            </div>
            <div style={{ fontSize: 9, color: "var(--faint)", fontWeight: 600 }}>
              {labels?.[i] ?? ""}
            </div>
          </div>
        );
      })}
    </div>
  );
}
