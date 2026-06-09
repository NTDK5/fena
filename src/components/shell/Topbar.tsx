import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";

interface Crumb {
  label: string;
  bold?: boolean;
}

export function Topbar({
  crumbs,
  children,
  showSearch = true,
}: {
  crumbs: Crumb[];
  children?: ReactNode;
  showSearch?: boolean;
}) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  return (
    <header className="topbar">
      <div className="crumbs">
        {crumbs.map((c, i) => (
          <span key={i} style={{ display: "contents" }}>
            {i > 0 && <span className="sep">/</span>}
            {c.bold ? <b>{c.label}</b> : <span>{c.label}</span>}
          </span>
        ))}
      </div>
      <div className="topbar-spacer" />
      {showSearch && (
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) navigate(`/spots?q=${encodeURIComponent(q.trim())}`);
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3-3" />
          </svg>
          <input
            placeholder="Search spots…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </form>
      )}
      {children}
    </header>
  );
}
