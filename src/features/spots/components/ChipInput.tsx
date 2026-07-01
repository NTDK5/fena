import { useState } from "react";

export function ChipInput({
  label,
  hint,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  hint?: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  const add = (raw: string) => {
    const next = raw
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean)
      .filter((v) => !values.includes(v));
    if (next.length) onChange([...values, ...next]);
    setDraft("");
  };

  return (
    <div style={{ marginBottom: 14 }}>
      <label className="field-label">{label}</label>
      {hint ? (
        <p className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
          {hint}
        </p>
      ) : null}
      <div className="row" style={{ gap: 6, flexWrap: "wrap", marginBottom: values.length ? 8 : 0 }}>
        {values.map((v) => (
          <span key={v} className="pill" style={{ padding: "4px 8px", fontSize: 12 }}>
            {v}
            <button
              type="button"
              className="btn ghost sm"
              style={{ marginLeft: 6, padding: "0 4px", minHeight: 0, lineHeight: 1 }}
              onClick={() => onChange(values.filter((x) => x !== v))}
              aria-label={`Remove ${v}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="row" style={{ gap: 8 }}>
        <input
          className="input"
          style={{ flex: 1 }}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
            }
          }}
        />
        <button type="button" className="btn sm" onClick={() => add(draft)}>
          Add
        </button>
      </div>
    </div>
  );
}
