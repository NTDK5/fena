import { useState } from "react";
import { WEEKDAY_LABELS, WEEKDAYS, type SpotHours, type Weekday } from "../constants";

function parseHour(value: string): number | null {
  if (value.trim() === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 24) return null;
  return n;
}

export function SpotHoursEditor({
  value,
  onChange,
}: {
  value: SpotHours;
  onChange: (next: SpotHours) => void;
}) {
  const [drafts, setDrafts] = useState<Partial<Record<Weekday, { open: string; close: string }>>>({});

  const setDay = (day: Weekday, open: string, close: string) => {
    setDrafts((prev) => ({ ...prev, [day]: { open, close } }));

    const start = parseHour(open);
    const end = parseHour(close);
    const next = { ...value };

    if (start == null && end == null) {
      delete next[day];
      onChange(next);
      return;
    }

    if (start != null && end != null) {
      next[day] = [start, end];
      onChange(next);
    }
  };

  const setClosed = (day: Weekday, isClosed: boolean) => {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[day];
      return next;
    });

    const next = { ...value };
    if (isClosed) {
      next[day] = null;
    } else {
      delete next[day];
    }
    onChange(next);
  };

  return (
    <div className="col" style={{ gap: 10 }}>
      {WEEKDAYS.map((day) => {
        const hours = value[day];
        const closed = hours === null;
        const draft = drafts[day];
        const openVal = closed ? "" : draft?.open ?? hours?.[0]?.toString() ?? "";
        const closeVal = closed ? "" : draft?.close ?? hours?.[1]?.toString() ?? "";

        return (
          <div key={day} className="row" style={{ gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ width: 92, fontSize: 12.5, fontWeight: 600 }}>{WEEKDAY_LABELS[day]}</span>
            <label className="row" style={{ gap: 6, fontSize: 12 }}>
              <input
                type="checkbox"
                checked={closed}
                onChange={(e) => setClosed(day, e.target.checked)}
              />
              Closed
            </label>
            {!closed && (
              <>
                <input
                  className="input"
                  style={{ width: 72 }}
                  placeholder="Open"
                  inputMode="decimal"
                  value={openVal}
                  onChange={(e) => setDay(day, e.target.value, closeVal)}
                />
                <span className="muted">–</span>
                <input
                  className="input"
                  style={{ width: 72 }}
                  placeholder="Close"
                  inputMode="decimal"
                  value={closeVal}
                  onChange={(e) => setDay(day, openVal, e.target.value)}
                />
                <span className="muted" style={{ fontSize: 11 }}>
                  24h (e.g. 8 → 17)
                </span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
