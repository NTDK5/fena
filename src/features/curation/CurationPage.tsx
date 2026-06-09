import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getWeeklySpotRank,
  getEditorsPicks,
  getWeeklyChampion,
  setEditorsPick,
  runWeeklyChampionJob,
} from "@/api/spots";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import { categoryLabel, duotoneFor, formatNumber } from "@/lib/format";
import type { Spot } from "@/types";
import "./curation.css";

type Tab = "champion" | "picks";

export function CurationPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("champion");
  const [previewIdx, setPreviewIdx] = useState(0);
  const [picks, setPicks] = useState<Spot[]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const rankQ = useQuery({ queryKey: ["weeklyspotrank"], queryFn: getWeeklySpotRank });
  const championQ = useQuery({ queryKey: ["weekly-champion"], queryFn: getWeeklyChampion });
  const picksQ = useQuery({ queryKey: ["editors-picks", 10], queryFn: () => getEditorsPicks(10) });

  useEffect(() => {
    if (picksQ.data) setPicks(picksQ.data);
  }, [picksQ.data]);

  const candidates = rankQ.data?.spots ?? [];
  const previewChampion = candidates[previewIdx]?.spot ?? championQ.data ?? null;

  const jobMut = useMutation({
    mutationFn: runWeeklyChampionJob,
    onSuccess: () => {
      toast("Weekly champion job ran");
      qc.invalidateQueries({ queryKey: ["weekly-champion"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const reorderMut = useMutation({
    mutationFn: async (ordered: Spot[]) => {
      await Promise.all(ordered.map((s, i) => setEditorsPick(s.id, true, i + 1)));
    },
    onSuccess: () => {
      toast("Editor’s picks order saved");
      qc.invalidateQueries({ queryKey: ["editors-picks"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const removePickMut = useMutation({
    mutationFn: (id: string) => setEditorsPick(id, false, null),
    onSuccess: () => {
      toast("Removed from editor’s picks");
      qc.invalidateQueries({ queryKey: ["editors-picks"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  function onDrop(dropIdx: number) {
    if (dragIdx === null || dragIdx === dropIdx) return;
    const next = [...picks];
    const [m] = next.splice(dragIdx, 1);
    next.splice(dropIdx, 0, m);
    setPicks(next);
    setDragIdx(null);
    reorderMut.mutate(next);
  }

  return (
    <>
      <Topbar crumbs={[{ label: "Catalog" }, { label: "Curation", bold: true }]} showSearch={false}>
        <span className="pill ember">
          <span className="dot" /> Live on Home
        </span>
        <button className="btn primary sm" disabled={jobMut.isPending} onClick={() => jobMut.mutate()}>
          {jobMut.isPending ? "Running…" : "Run champion job"}
        </button>
      </Topbar>
      <MainScroll>
        <PageHead
          title="Curation desk"
          sub="Program the Weekly Champion and order Editor’s Picks. Changes preview live on the right."
        />

        <div className="tabs">
          <button className={`tab ${tab === "champion" ? "active" : ""}`} onClick={() => setTab("champion")}>
            Weekly Champion
          </button>
          <button className={`tab ${tab === "picks" ? "active" : ""}`} onClick={() => setTab("picks")}>
            Editor’s Picks
          </button>
        </div>

        <div className="cur-grid">
          <div className="col" style={{ gap: 18 }}>
            {tab === "champion" ? (
              <>
                <div
                  className={`champ-editor ${previewChampion?.thumbnail ? "" : duotoneFor(previewChampion?.category)}`}
                  style={
                    previewChampion?.thumbnail
                      ? { backgroundImage: `linear-gradient(180deg, oklch(20% 0.04 280 /.2), oklch(18% 0.05 280 /.9)), url(${previewChampion.thumbnail})` }
                      : undefined
                  }
                >
                  <span className="pill">👑 {candidates[previewIdx] ? "Staged champion (preview)" : "Current champion"}</span>
                  <h2>{previewChampion?.title ?? "No champion yet"}</h2>
                  {previewChampion && (
                    <>
                      <div className="loc">
                        📍 {previewChampion.address} · {categoryLabel(previewChampion.category)} · ★ {previewChampion.ratingAvg?.toFixed(1)} ({previewChampion.ratingCount})
                      </div>
                      <div className="cstat">
                        <div>
                          <b>{formatNumber(previewChampion.visitCount)}</b>
                          <span>total visits</span>
                        </div>
                        <div>
                          <b>{previewChampion.ratingAvg?.toFixed(1)}</b>
                          <span>rating</span>
                        </div>
                        <div>
                          <b>{formatNumber(previewChampion.ratingCount)}</b>
                          <span>reviews</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="card pad">
                  <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                    <h3 style={{ fontSize: 15 }}>Champion candidates</h3>
                    <span className="muted" style={{ fontSize: 12 }}>Ranked by this week’s momentum</span>
                  </div>
                  <p className="muted" style={{ fontSize: 12.5, marginBottom: 14 }}>
                    Preview a candidate as champion. Rotation is applied by the weekly job.
                  </p>
                  {rankQ.isLoading ? (
                    <CardSkeleton rows={3} />
                  ) : candidates.length ? (
                    candidates.map((c, i) => (
                      <div className="candidate" key={c.spotId}>
                        <span className="rank">{i + 1}</span>
                        <div
                          className={`thumb ${c.spot?.thumbnail ? "" : duotoneFor(c.spot?.category)}`}
                          style={c.spot?.thumbnail ? { backgroundImage: `url(${c.spot.thumbnail})` } : undefined}
                        />
                        <div className="meta">
                          <b>{c.spot?.title}</b>
                          <span>
                            {categoryLabel(c.spot?.category)} · ★ {c.spot?.ratingAvg?.toFixed(1)} ({c.spot?.ratingCount})
                          </span>
                        </div>
                        <div className="right">
                          <div className="mono">score {c.score.toFixed(1)}</div>
                          {i === previewIdx ? (
                            <span className="pill ember" style={{ marginTop: 5 }}>
                              <span className="dot" /> Previewing
                            </span>
                          ) : (
                            <button className="btn sm" style={{ marginTop: 5 }} onClick={() => setPreviewIdx(i)}>
                              Preview
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="muted" style={{ fontSize: 12.5 }}>No ranked candidates yet.</p>
                  )}
                </div>
              </>
            ) : (
              <div className="card pad">
                <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                  <h3 style={{ fontSize: 15 }}>Editor’s Picks order</h3>
                  <span className="pill ok">
                    <span className="dot" /> {picks.length} live
                  </span>
                </div>
                <p className="muted" style={{ fontSize: 12.5, marginBottom: 14 }}>
                  Drag to reorder. The first three appear in the Home “Picks tonight” rail. Order persists to <span className="mono">weeklyRank</span>.
                </p>
                {picksQ.isLoading ? (
                  <CardSkeleton rows={3} />
                ) : picks.length ? (
                  picks.map((p, i) => (
                    <div
                      className={`candidate ${dragIdx === i ? "dragging" : ""}`}
                      key={p.id}
                      draggable
                      onDragStart={() => setDragIdx(i)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => onDrop(i)}
                    >
                      <span className="handle">⠿</span>
                      <span className="rank">{i + 1}</span>
                      <div
                        className={`thumb ${p.thumbnail ? "" : duotoneFor(p.category)}`}
                        style={p.thumbnail ? { backgroundImage: `url(${p.thumbnail})` } : undefined}
                      />
                      <div className="meta">
                        <b>{p.title}</b>
                        <span>
                          {categoryLabel(p.category)}
                          {i < 3 ? " · in Home rail" : ""}
                        </span>
                      </div>
                      <div className="right row" style={{ gap: 8 }}>
                        {i < 3 ? (
                          <span className="pill ok">
                            <span className="dot" /> Live
                          </span>
                        ) : (
                          <span className="pill">Queued</span>
                        )}
                        <button className="btn ghost sm danger" onClick={() => removePickMut.mutate(p.id)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="muted" style={{ fontSize: 12.5 }}>
                    No editor’s picks yet. Mark spots as editor’s picks from the Spots screen.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Phone preview */}
          <div className="phone-wrap">
            <div className="section-label" style={{ textAlign: "center", marginBottom: 12 }}>
              Live mobile preview · Home
            </div>
            <div className="phone">
              <div className="phone-screen">
                <div className="notch" />
                <div className="ph-scroll">
                  <div className="ph-status">
                    <span>9:41</span>
                    <span>FENA</span>
                    <span>▮▮▮</span>
                  </div>
                  <div className="ph-head">
                    <div className="word">ፍና</div>
                    <h3>Where paths meet evening</h3>
                  </div>
                  <div className="ph-chips">
                    <span className="ph-chip on">Tonight</span>
                    <span className="ph-chip">Café</span>
                    <span className="ph-chip">Rooftop</span>
                    <span className="ph-chip">Gallery</span>
                  </div>
                  <div
                    className={`ph-champ ${previewChampion?.thumbnail ? "" : duotoneFor(previewChampion?.category)}`}
                    style={
                      previewChampion?.thumbnail
                        ? { backgroundImage: `linear-gradient(180deg,transparent 30%, oklch(14% 0.04 280 /.95)), url(${previewChampion.thumbnail})` }
                        : undefined
                    }
                  >
                    <span className="crown">👑 This week’s champion</span>
                    <h4>{previewChampion?.title ?? "—"}</h4>
                    <p>
                      {categoryLabel(previewChampion?.category)} · ★ {previewChampion?.ratingAvg?.toFixed(1) ?? "—"}
                    </p>
                  </div>
                  <div className="ph-sec">
                    Picks tonight <span>see all</span>
                  </div>
                  <div className="ph-picks">
                    {picks.slice(0, 3).map((p) => (
                      <div className="ph-pick" key={p.id}>
                        <div
                          className={`img ${p.thumbnail ? "" : duotoneFor(p.category)}`}
                          style={p.thumbnail ? { backgroundImage: `url(${p.thumbnail})` } : undefined}
                        />
                        <b>{p.title}</b>
                        <span>{categoryLabel(p.category)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <p className="muted" style={{ fontSize: 11.5, textAlign: "center", marginTop: 12 }}>
              Reflects unpublished edits · run the job to push champion live
            </p>
          </div>
        </div>
      </MainScroll>
    </>
  );
}
