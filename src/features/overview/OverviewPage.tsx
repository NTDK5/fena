import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { getOverview, getEngagement } from "@/api/admin";
import { getEditorsPicks } from "@/api/spots";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { Sparkline } from "@/components/charts/Sparkline";
import { BarTrend } from "@/components/charts/BarTrend";
import { CardSkeleton, ErrorState } from "@/components/ui/states";
import { formatNumber, timeAgo, categoryLabel, duotoneFor } from "@/lib/format";
import "./overview.css";

const ACTIVITY_COLORS: Record<string, string> = {
  spot_created: "var(--ok)",
  review_created: "var(--info)",
  champion: "var(--ember)",
  review_removed: "var(--danger)",
  review_hidden: "var(--warn)",
  settings_updated: "var(--indigo)",
};

export function OverviewPage() {
  const navigate = useNavigate();
  const overviewQ = useQuery({ queryKey: ["overview"], queryFn: getOverview });
  const engagementQ = useQuery({ queryKey: ["engagement", "overview"], queryFn: () => getEngagement() });
  const picksQ = useQuery({ queryKey: ["editors-picks", 3], queryFn: () => getEditorsPicks(6) });

  const k = overviewQ.data?.kpis;
  const visitsSeries = engagementQ.data?.visits.map((v) => v.value) ?? [];
  const signupSeries = engagementQ.data?.signups.map((v) => v.value) ?? [];

  return (
    <>
      <Topbar crumbs={[{ label: "Platform Pulse", bold: true }]}>
        <button className="btn primary sm" onClick={() => navigate("/spots/new")}>
          + New spot
        </button>
      </Topbar>
      <MainScroll>
        <PageHead title="Platform Pulse" sub="How the field guide is doing right now.">
          <span className="pill ok">
            <span className="dot" /> All systems nominal
          </span>
        </PageHead>

        {overviewQ.isError ? (
          <ErrorState error={overviewQ.error} onRetry={() => overviewQ.refetch()} />
        ) : overviewQ.isLoading || !k ? (
          <div className="grid kpi-grid">
            {[0, 1, 2, 3].map((i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <>
            <div className="grid kpi-grid" style={{ marginBottom: 16 }}>
              <div className="card kpi">
                <div className="lab">Weekly active explorers</div>
                <div className="val">{formatNumber(k.weeklyActiveUsers)}</div>
                <div className="delta up">total users {formatNumber(k.userCount)}</div>
                <div className="spark">
                  <Sparkline data={signupSeries.length > 1 ? signupSeries : [1, 2, 2, 3]} height={34} />
                </div>
              </div>
              <div className="card kpi">
                <div className="lab">Spots in catalog</div>
                <div className="val">
                  {formatNumber(k.spotTotal)} <small>+{k.newSpots7d} new</small>
                </div>
                <div className="delta up">{k.spotsByStatus.approved} approved</div>
                <div className="spark">
                  <Sparkline data={[k.spotsByStatus.pending + 1, k.spotsByStatus.approved + 1]} color="var(--moss)" height={34} />
                </div>
              </div>
              <div className="card kpi">
                <div className="lab">Visits stamped · 7d</div>
                <div className="val">{formatNumber(k.visits7d)}</div>
                <div className={`delta ${(k.visitsDelta ?? 0) >= 0 ? "up" : "down"}`}>
                  {k.visitsDelta == null ? "—" : `${k.visitsDelta >= 0 ? "▲" : "▼"} ${Math.abs(k.visitsDelta).toFixed(1)}% vs prev week`}
                </div>
                <div className="spark">
                  <Sparkline data={visitsSeries.length > 1 ? visitsSeries.slice(-11) : [4, 6, 5, 8]} color="var(--gold)" height={34} />
                </div>
              </div>
              <div className="card kpi">
                <div className="lab">Avg. spot rating</div>
                <div className="val">
                  {k.avgRating.toFixed(2)} <small>/ 5</small>
                </div>
                <div className="delta up">{formatNumber(k.reviews7d)} reviews · 7d</div>
                <div className="spark">
                  <Sparkline data={[k.avgRating, k.avgRating, k.avgRating + 0.1, k.avgRating]} color="var(--rose)" height={34} />
                </div>
              </div>
            </div>

            <div className="grid pulse-grid">
              <div className="col" style={{ gap: 16 }}>
                <div className="card">
                  <div className="card-head">
                    <h3>This week’s curation</h3>
                    <div className="spacer" />
                    <Link className="btn ghost sm" to="/curation">
                      Open curation →
                    </Link>
                  </div>
                  <div style={{ padding: 18 }}>
                    <div className="grid" style={{ gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
                      <div
                        className={`champ-hero ${overviewQ.data?.champion?.thumbnail ? "" : duotoneFor(overviewQ.data?.champion?.category)}`}
                        style={
                          overviewQ.data?.champion?.thumbnail
                            ? { backgroundImage: `linear-gradient(180deg, transparent 30%, oklch(18% 0.04 280 /.92)), url(${overviewQ.data.champion.thumbnail})` }
                            : undefined
                        }
                      >
                        {overviewQ.data?.champion ? (
                          <>
                            <div className="tagrow">
                              <span className="pill" style={{ background: "rgba(0,0,0,.35)", color: "#fff", border: 0 }}>
                                👑 Weekly Champion
                              </span>
                            </div>
                            <h2>{overviewQ.data.champion.title}</h2>
                            <div className="loc">📍 {overviewQ.data.champion.address}</div>
                            <div className="champ-stats">
                              <div>
                                <b>{formatNumber(overviewQ.data.champion.visitCount)}</b>
                                <span>total visits</span>
                              </div>
                              <div>
                                <b>{overviewQ.data.champion.ratingAvg.toFixed(1)}</b>
                                <span>rating</span>
                              </div>
                              <div>
                                <b>{formatNumber(overviewQ.data.champion.ratingCount)}</b>
                                <span>reviews</span>
                              </div>
                            </div>
                          </>
                        ) : (
                          <h2>No champion set</h2>
                        )}
                      </div>
                      <div className="col">
                        <div className="section-label">Editor’s Picks · live</div>
                        <div className="pick-strip">
                          {(picksQ.data ?? []).slice(0, 5).map((p) => (
                            <Link className="pick" to={`/spots/${p.id}`} key={p.id}>
                              <div
                                className={`img ${p.thumbnail ? "" : duotoneFor(p.category)}`}
                                style={p.thumbnail ? { backgroundImage: `url(${p.thumbnail})` } : undefined}
                              />
                              <div className="cap">
                                <b>{p.title}</b>
                                <span>
                                  {categoryLabel(p.category)}
                                  {p.weeklyRank ? ` · #${p.weeklyRank}` : ""}
                                </span>
                              </div>
                            </Link>
                          ))}
                          {picksQ.data && picksQ.data.length === 0 && (
                            <span className="muted" style={{ fontSize: 12 }}>
                              No editor’s picks yet.
                            </span>
                          )}
                        </div>
                        <div className="divider" />
                        <Link className="btn sm" to="/curation" style={{ width: "100%" }}>
                          Manage picks & champion
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <div className="card-head">
                    <h3>Visits & signups — last 30 days</h3>
                    <div className="spacer" />
                    <span className="pill">
                      <span className="dot" style={{ background: "var(--ember)" }} /> Visits
                    </span>
                    <span className="pill">
                      <span className="dot" style={{ background: "var(--moss)" }} /> Signups
                    </span>
                  </div>
                  <div style={{ padding: 18 }}>
                    {visitsSeries.length > 0 ? (
                      <BarTrend primary={visitsSeries} secondary={signupSeries} height={150} />
                    ) : (
                      <CardSkeleton rows={1} />
                    )}
                  </div>
                </div>
              </div>

              <div className="col" style={{ gap: 16 }}>
                <div className="card pad">
                  <div className="row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
                    <h3 style={{ fontSize: 15 }}>Moderation backlog</h3>
                    <Link className="pill danger" to="/moderation">
                      <span className="dot" /> {k.openModeration} open
                    </Link>
                  </div>
                  <div style={{ marginBottom: 11 }}>
                    <div className="row" style={{ justifyContent: "space-between", marginBottom: 5 }}>
                      <span style={{ fontSize: 12.5 }}>Pending reviews</span>
                      <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>
                        {k.openModeration}
                      </span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${Math.min(100, k.openModeration * 4)}%`, background: "var(--rose)" }} />
                    </div>
                  </div>
                  <Link className="btn sm" to="/moderation" style={{ width: "100%", marginTop: 8 }}>
                    Open the queue
                  </Link>
                </div>

                <div className="card pad">
                  <h3 style={{ fontSize: 15, marginBottom: 6 }}>Top spots</h3>
                  {overviewQ.data?.topSpots.map((s, i) => (
                    <Link className="mini-rank" to={`/spots/${s.id}`} key={s.id}>
                      <span className="r">{i + 1}</span>
                      <span className="nm">{s.title}</span>
                      <span className="v">{formatNumber(s.visitCount)}</span>
                    </Link>
                  ))}
                </div>

                <div className="card pad">
                  <h3 style={{ fontSize: 15, marginBottom: 10 }}>Recent activity</h3>
                  {overviewQ.data?.activity.length ? (
                    overviewQ.data.activity.map((e) => (
                      <div className="event" key={e.id}>
                        <span className="dot" style={{ background: ACTIVITY_COLORS[e.kind] ?? "var(--faint)" }} />
                        <div>
                          <div className="t">{e.title}</div>
                          <div className="m">
                            {timeAgo(e.at)}
                            {e.actor ? ` · ${e.actor}` : ""}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="muted" style={{ fontSize: 12.5 }}>
                      No recent activity yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </MainScroll>
    </>
  );
}
