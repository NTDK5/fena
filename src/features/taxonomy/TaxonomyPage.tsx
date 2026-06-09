import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listVibes, createVibe, updateVibe, deleteVibe } from "@/api/vibes";
import { getMoods, createMood, updateMood, deleteMood } from "@/api/admin";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { Modal } from "@/components/ui/Modal";
import { CardSkeleton, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import type { Mood, Vibe } from "@/types";

const COLOR_SWATCHES = [
  "#d96a3c", "#7d5bd6", "#3c8fd9", "#3cb371", "#b8893c", "#c44b6e",
];

export function TaxonomyPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"vibes" | "moods">("vibes");
  const [vibeModal, setVibeModal] = useState<Vibe | "new" | null>(null);
  const [moodModal, setMoodModal] = useState<Mood | "new" | null>(null);

  const vibesQ = useQuery({ queryKey: ["vibes"], queryFn: listVibes });
  const moodsQ = useQuery({ queryKey: ["moods"], queryFn: getMoods });

  const vibeMut = useMutation({
    mutationFn: (v: { id?: string; name: string; icon: string; color: string }) =>
      v.id ? updateVibe(v.id, v) : createVibe(v),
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

  return (
    <>
      <Topbar crumbs={[{ label: "Catalog" }, { label: "Vibes & Moods", bold: true }]} showSearch={false}>
        {tab === "vibes" ? (
          <button className="btn primary sm" onClick={() => setVibeModal("new")}>
            + New vibe
          </button>
        ) : (
          <button className="btn primary sm" onClick={() => setMoodModal("new")}>
            + New mood
          </button>
        )}
      </Topbar>
      <MainScroll>
        <PageHead
          title="Taxonomy"
          sub="Vibes drive the chips explorers tap on Home. Moods shape each spot’s character. Edits ripple across the catalog."
        />

        <div className="tabs">
          <button className={`tab ${tab === "vibes" ? "active" : ""}`} onClick={() => setTab("vibes")}>
            Vibes <span className="pill" style={{ marginLeft: 6, padding: "1px 8px" }}>{vibesQ.data?.length ?? 0}</span>
          </button>
          <button className={`tab ${tab === "moods" ? "active" : ""}`} onClick={() => setTab("moods")}>
            Moods <span className="pill" style={{ marginLeft: 6, padding: "1px 8px" }}>{moodsQ.data?.length ?? 0}</span>
          </button>
        </div>

        {tab === "vibes" ? (
          vibesQ.isError ? (
            <ErrorState error={vibesQ.error} onRetry={() => vibesQ.refetch()} />
          ) : vibesQ.isLoading ? (
            <CardSkeleton rows={4} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {vibesQ.data?.map((v) => (
                <div className="card" key={v.id} style={{ display: "flex", alignItems: "center", gap: 13, padding: 13 }}>
                  <div
                    style={{ width: 46, height: 46, borderRadius: 11, flex: "none", background: v.color || "var(--ember)" }}
                  />
                  <div style={{ flex: 1 }}>
                    <b style={{ fontSize: 14, display: "block" }}>
                      {v.icon} {v.name}
                    </b>
                    <span className="mono" style={{ fontSize: 11, color: "var(--faint)" }}>{v.color}</span>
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
              {vibesQ.data?.length === 0 && <p className="muted">No vibes yet — add the first one.</p>}
            </div>
          )
        ) : moodsQ.isError ? (
          <ErrorState error={moodsQ.error} onRetry={() => moodsQ.refetch()} />
        ) : moodsQ.isLoading ? (
          <CardSkeleton rows={4} />
        ) : (
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            {moodsQ.data?.map((m) => (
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
            {moodsQ.data?.length === 0 && <p className="muted">No moods yet — add the first one.</p>}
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
  onSave: (v: { id?: string; name: string; icon: string; color: string }) => void;
  busy: boolean;
  swatches: string[];
}) {
  const [name, setName] = useState(vibe?.name ?? "");
  const [icon, setIcon] = useState(vibe?.icon ?? "✨");
  const [color, setColor] = useState(vibe?.color ?? swatches[0]);

  return (
    <Modal
      title={vibe ? "Edit vibe" : "New vibe"}
      onClose={onClose}
      footer={
        <>
          <button className="btn sm" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary sm" disabled={busy || !name.trim()} onClick={() => onSave({ id: vibe?.id, name: name.trim(), icon, color })}>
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
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        {swatches.map((s) => (
          <button
            key={s}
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
