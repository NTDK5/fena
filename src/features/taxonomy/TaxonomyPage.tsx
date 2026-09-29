import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listVibes, createVibe, updateVibe, deleteVibe } from "@/api/vibes";
import {
  getMoods,
  createMood,
  updateMood,
  deleteMood,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "@/api/admin";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { Modal } from "@/components/ui/Modal";
import { CardSkeleton, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import type { Mood, Vibe, Category } from "@/types";
import { duotoneFor } from "@/lib/format";

const COLOR_SWATCHES = [
  "#d96a3c", "#7d5bd6", "#3c8fd9", "#3cb371", "#b8893c", "#c44b6e",
];

const THEME_KEYS = [
  "cafe",
  "roof",
  "gallery",
  "park",
  "night",
  "alley",
  "water",
  "desert",
  "studio",
  "court",
  "paper",
  "cream",
] as const;

type Tab = "vibes" | "moods" | "categories";

export function TaxonomyPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("vibes");
  const [query, setQuery] = useState("");
  const [vibeModal, setVibeModal] = useState<Vibe | "new" | null>(null);
  const [moodModal, setMoodModal] = useState<Mood | "new" | null>(null);
  const [catModal, setCatModal] = useState<Category | "new" | null>(null);

  const vibesQ = useQuery({ queryKey: ["vibes"], queryFn: listVibes });
  const moodsQ = useQuery({ queryKey: ["moods"], queryFn: getMoods });
  const catsQ = useQuery({ queryKey: ["admin-categories"], queryFn: getCategories });
  const needle = query.trim().toLowerCase();
  const matches = (...parts: Array<string | number | null | undefined>) =>
    !needle || parts.filter((part) => part != null && part !== "").join(" ").toLowerCase().includes(needle);
  const vibes = (vibesQ.data ?? []).filter((v) =>
    matches(v.name, v.icon, v.color, v.themeKey, v.family)
  );
  const categories = (catsQ.data ?? []).filter((c) =>
    matches(c.label, c.slug, c.icon, c.themeKey)
  );
  const moods = (moodsQ.data ?? []).filter((m) => matches(m.name, m.icon));

  const vibeMut = useMutation({
    mutationFn: (v: {
      id?: string;
      name: string;
      icon: string;
      color: string;
      themeKey?: string | null;
    }) => (v.id ? updateVibe(v.id, v) : createVibe(v)),
    onSuccess: () => {
      toast("Vibe saved");
      qc.invalidateQueries({ queryKey: ["vibes"] });
      setVibeModal(null);
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });
  const vibeDel = useMutation({
    mutationFn: (id: string) => deleteVibe(id),
    onSuccess: () => {
      toast("Vibe deleted");
      qc.invalidateQueries({ queryKey: ["vibes"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const moodMut = useMutation({
    mutationFn: (m: { id?: string; name: string; icon: string }) =>
      m.id ? updateMood(m.id, m) : createMood(m),
    onSuccess: () => {
      toast("Mood saved");
      qc.invalidateQueries({ queryKey: ["moods"] });
      setMoodModal(null);
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });
  const moodDel = useMutation({
    mutationFn: (id: string) => deleteMood(id),
    onSuccess: () => {
      toast("Mood deleted");
      qc.invalidateQueries({ queryKey: ["moods"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const catMut = useMutation({
    mutationFn: (c: {
      id?: string;
      label: string;
      slug?: string;
      icon: string;
      themeKey: string;
      sortOrder?: number;
      active?: boolean;
    }) => (c.id ? updateCategory(c.id, c) : createCategory(c)),
    onSuccess: () => {
      toast("Category saved");
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      setCatModal(null);
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });
  const catDel = useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: (res) => {
      toast(
        res && typeof res === "object" && "deactivated" in res && res.deactivated
          ? "Category deactivated (still used by spots)"
          : "Category deleted"
      );
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  return (
    <>
      <Topbar crumbs={[{ label: "Catalog" }, { label: "Taxonomy", bold: true }]} showSearch={false}>
        {tab === "vibes" ? (
          <button className="btn primary sm" onClick={() => setVibeModal("new")}>
            + New vibe
          </button>
        ) : tab === "moods" ? (
          <button className="btn primary sm" onClick={() => setMoodModal("new")}>
            + New mood
          </button>
        ) : (
          <button className="btn primary sm" onClick={() => setCatModal("new")}>
            + New category
          </button>
        )}
      </Topbar>
      <MainScroll>
        <PageHead
          title="Taxonomy"
          sub="Vibes drive reaction chips. Categories set the default spot theme until reactions land. Moods shape spot character."
        />

        <div className="tabs">
          <button className={`tab ${tab === "vibes" ? "active" : ""}`} onClick={() => setTab("vibes")}>
            Vibes{" "}
            <span className="pill" style={{ marginLeft: 6, padding: "1px 8px" }}>
              {vibesQ.data?.length ?? 0}
            </span>
          </button>
          <button className={`tab ${tab === "categories" ? "active" : ""}`} onClick={() => setTab("categories")}>
            Categories{" "}
            <span className="pill" style={{ marginLeft: 6, padding: "1px 8px" }}>
              {catsQ.data?.length ?? 0}
            </span>
          </button>
          <button className={`tab ${tab === "moods" ? "active" : ""}`} onClick={() => setTab("moods")}>
            Moods{" "}
            <span className="pill" style={{ marginLeft: 6, padding: "1px 8px" }}>
              {moodsQ.data?.length ?? 0}
            </span>
          </button>
        </div>

        <input
          className="input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            tab === "vibes"
              ? "Search vibes"
              : tab === "categories"
                ? "Search categories"
                : "Search moods"
          }
          style={{ marginBottom: 14, maxWidth: 360 }}
        />

        {tab === "vibes" ? (
          vibesQ.isError ? (
            <ErrorState error={vibesQ.error} onRetry={() => vibesQ.refetch()} />
          ) : vibesQ.isLoading ? (
            <CardSkeleton rows={4} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {vibes.map((v) => (
                <div className="card" key={v.id} style={{ display: "flex", alignItems: "center", gap: 13, padding: 13 }}>
                  <div
                    style={{ width: 46, height: 46, borderRadius: 11, flex: "none", background: v.color || "var(--ember)" }}
                  />
                  <div style={{ flex: 1 }}>
                    <b style={{ fontSize: 14, display: "block" }}>
                      {v.icon} {v.name}
                    </b>
                    <span className="mono" style={{ fontSize: 11, color: "var(--faint)" }}>
                      {v.color}
                      {v.themeKey ? ` · theme ${v.themeKey}` : ""}
                    </span>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn ghost sm" onClick={() => setVibeModal(v)}>
                      Edit
                    </button>
                    <button
                      className="btn ghost sm danger"
                      onClick={() => {
                        if (confirm(`Delete vibe “${v.name}”?`)) vibeDel.mutate(v.id);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {vibes.length === 0 && (
                <p className="muted">{needle ? "No vibes match that search." : "No vibes yet — add the first one."}</p>
              )}
            </div>
          )
        ) : tab === "categories" ? (
          catsQ.isError ? (
            <ErrorState error={catsQ.error} onRetry={() => catsQ.refetch()} />
          ) : catsQ.isLoading ? (
            <CardSkeleton rows={4} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {categories.map((c) => (
                <div className="card" key={c.id} style={{ display: "flex", alignItems: "center", gap: 13, padding: 13 }}>
                  <div
                    className={duotoneFor(c.slug, c.themeKey)}
                    style={{ width: 46, height: 46, borderRadius: 11, flex: "none" }}
                  />
                  <div style={{ flex: 1 }}>
                    <b style={{ fontSize: 14, display: "block" }}>
                      {c.icon ? `${c.icon} ` : ""}
                      {c.label}
                      {!c.active ? (
                        <span className="pill" style={{ marginLeft: 8, padding: "1px 8px", opacity: 0.7 }}>
                          inactive
                        </span>
                      ) : null}
                    </b>
                    <span className="mono" style={{ fontSize: 11, color: "var(--faint)" }}>
                      {c.slug} · theme {c.themeKey} · {c.spotCount ?? 0} spots
                    </span>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn ghost sm" onClick={() => setCatModal(c)}>
                      Edit
                    </button>
                    <button
                      className="btn ghost sm danger"
                      onClick={() => {
                        if (confirm(`Delete category “${c.label}”? Spots using it will keep the slug; the category will deactivate.`)) {
                          catDel.mutate(c.id);
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {categories.length === 0 && (
                <p className="muted">{needle ? "No categories match that search." : "No categories yet — add the first one."}</p>
              )}
            </div>
          )
        ) : moodsQ.isError ? (
          <ErrorState error={moodsQ.error} onRetry={() => moodsQ.refetch()} />
        ) : moodsQ.isLoading ? (
          <CardSkeleton rows={4} />
        ) : (
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            {moods.map((m) => (
              <div className="card pad" key={m.id}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h4 style={{ fontSize: 15 }}>
                    {m.icon} {m.name}
                  </h4>
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn ghost sm" onClick={() => setMoodModal(m)}>
                      Edit
                    </button>
                    <button
                      className="btn ghost sm danger"
                      onClick={() => {
                        if (confirm(`Delete mood “${m.name}”?`)) moodDel.mutate(m.id);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                  {m.spotCount ?? 0} spots use this mood
                </p>
              </div>
            ))}
            {moods.length === 0 && (
              <p className="muted">{needle ? "No moods match that search." : "No moods yet — add the first one."}</p>
            )}
          </div>
        )}
      </MainScroll>

      {vibeModal && (
        <VibeModal
          vibe={vibeModal === "new" ? null : vibeModal}
          busy={vibeMut.isPending}
          onClose={() => setVibeModal(null)}
          onSave={(v) => vibeMut.mutate(v)}
          swatches={COLOR_SWATCHES}
        />
      )}
      {moodModal && (
        <MoodModal
          mood={moodModal === "new" ? null : moodModal}
          busy={moodMut.isPending}
          onClose={() => setMoodModal(null)}
          onSave={(m) => moodMut.mutate(m)}
        />
      )}
      {catModal && (
        <CategoryModal
          category={catModal === "new" ? null : catModal}
          busy={catMut.isPending}
          onClose={() => setCatModal(null)}
          onSave={(c) => catMut.mutate(c)}
        />
      )}
    </>
  );
}

function VibeModal({
  vibe,
  onClose,
  onSave,
  busy,
  swatches,
}: {
  vibe: Vibe | null;
  onClose: () => void;
  onSave: (v: {
    id?: string;
    name: string;
    icon: string;
    color: string;
    themeKey?: string | null;
  }) => void;
  busy: boolean;
  swatches: string[];
}) {
  const [name, setName] = useState(vibe?.name ?? "");
  const [icon, setIcon] = useState(vibe?.icon ?? "✨");
  const [color, setColor] = useState(vibe?.color ?? swatches[0]);
  const [themeKey, setThemeKey] = useState(vibe?.themeKey ?? "");

  return (
    <Modal
      title={vibe ? "Edit vibe" : "New vibe"}
      onClose={onClose}
      footer={
        <>
          <button className="btn sm" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn primary sm"
            disabled={busy || !name.trim()}
            onClick={() =>
              onSave({
                id: vibe?.id,
                name: name.trim(),
                icon,
                color,
                themeKey: themeKey || null,
              })
            }
          >
            {busy ? "Saving…" : "Save vibe"}
          </button>
        </>
      }
    >
      <label className="field-label">Name</label>
      <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Lamplit" style={{ marginBottom: 14 }} />
      <label className="field-label">Icon (emoji)</label>
      <input className="input" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="✨" style={{ marginBottom: 14 }} />
      <label className="field-label">Color</label>
      <div className="row" style={{ gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {swatches.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setColor(s)}
            style={{
              width: 30,
              height: 30,
              borderRadius: 7,
              background: s,
              border: color === s ? "2px solid var(--ink)" : "2px solid transparent",
              cursor: "pointer",
            }}
          />
        ))}
        <input className="input" style={{ maxWidth: 120 }} value={color} onChange={(e) => setColor(e.target.value)} />
      </div>
      <label className="field-label">Spot theme (when this vibe leads reactions)</label>
      <select className="input" value={themeKey} onChange={(e) => setThemeKey(e.target.value)}>
        <option value="">Infer from name</option>
        {THEME_KEYS.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
    </Modal>
  );
}

function MoodModal({
  mood,
  onClose,
  onSave,
  busy,
}: {
  mood: Mood | null;
  onClose: () => void;
  onSave: (m: { id?: string; name: string; icon: string }) => void;
  busy: boolean;
}) {
  const [name, setName] = useState(mood?.name ?? "");
  const [icon, setIcon] = useState(mood?.icon ?? "");

  return (
    <Modal
      title={mood ? "Edit mood" : "New mood"}
      onClose={onClose}
      footer={
        <>
          <button className="btn sm" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary sm" disabled={busy || !name.trim()} onClick={() => onSave({ id: mood?.id, name: name.trim(), icon })}>
            {busy ? "Saving…" : "Save mood"}
          </button>
        </>
      }
    >
      <label className="field-label">Name</label>
      <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Energy" style={{ marginBottom: 14 }} />
      <label className="field-label">Icon (emoji)</label>
      <input className="input" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="⚡" />
    </Modal>
  );
}

function CategoryModal({
  category,
  onClose,
  onSave,
  busy,
}: {
  category: Category | null;
  onClose: () => void;
  onSave: (c: {
    id?: string;
    label: string;
    slug?: string;
    icon: string;
    themeKey: string;
    sortOrder?: number;
    active?: boolean;
  }) => void;
  busy: boolean;
}) {
  const [label, setLabel] = useState(category?.label ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [icon, setIcon] = useState(category?.icon ?? "");
  const [themeKey, setThemeKey] = useState(category?.themeKey ?? "cafe");
  const [sortOrder, setSortOrder] = useState(String(category?.sortOrder ?? 200));
  const [active, setActive] = useState(category?.active ?? true);

  return (
    <Modal
      title={category ? "Edit category" : "New category"}
      onClose={onClose}
      footer={
        <>
          <button className="btn sm" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn primary sm"
            disabled={busy || !label.trim()}
            onClick={() =>
              onSave({
                id: category?.id,
                label: label.trim(),
                slug: slug.trim() || undefined,
                icon: icon.trim(),
                themeKey,
                sortOrder: Number(sortOrder) || 0,
                active,
              })
            }
          >
            {busy ? "Saving…" : "Save category"}
          </button>
        </>
      }
    >
      <label className="field-label">Label</label>
      <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Bookstore" style={{ marginBottom: 14 }} />
      <label className="field-label">Slug {category ? "(renames update spots)" : "(optional — from label)"}</label>
      <input className="input mono" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="bookstore" style={{ marginBottom: 14 }} />
      <label className="field-label">Icon (Ionicons name or emoji)</label>
      <input className="input" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="book" style={{ marginBottom: 14 }} />
      <label className="field-label">Default theme (0 reactions)</label>
      <select className="input" value={themeKey} onChange={(e) => setThemeKey(e.target.value)} style={{ marginBottom: 14 }}>
        {THEME_KEYS.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
      <label className="field-label">Sort order</label>
      <input className="input" type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} style={{ marginBottom: 14 }} />
      <label className="row" style={{ gap: 8, alignItems: "center" }}>
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Active (shown in app filters)
      </label>
    </Modal>
  );
}
