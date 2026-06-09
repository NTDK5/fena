import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getEngagement, getCatalog, getSocial, getChampionAnalytics } from "@/api/admin";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { MultiLine } from "@/components/charts/MultiLine";
import { Donut } from "@/components/charts/Donut";
import { CardSkeleton } from "@/components/ui/states";
import { formatNumber, categoryLabel } from "@/lib/format";
import "./analytics.css";

const RANGES = [
  { id: "7d", label: "7d", days: 7 },
  { id: "30d", label: "30d", days: 30 },
  { id: "90d", label: "90d", days: 90 },
];

const VIBE_COLORS = ["var(--ember)", "var(--indigo)", "var(--gold)", "var(--moss)", "oklch(50% 0.06 60)", "var(--rose)"];

function rangeParams(days: number) {
  const to = new Date();
  const from = new Date(Date.now() - days * 86400000);
  return { from: from.toISOString(), to: to.toISOString() };
}

export function AnalyticsPage() {
  const [range, setRange] = useState(RANGES[1]);
  const params = useMemo(() => rangeParams(range.days), [range]);

  const engagementQ = useQuery({ queryKey: ["engagement", params], queryFn: () => getEngagement(params) });
  const catalogQ = useQuery({ queryKey: ["catalog", params], queryFn: () => getCatalog(params) });
  const socialQ = useQuery({ queryKey: ["social", params], queryFn: () => getSocial(params) });
  const championQ = useQuery({ queryKey: ["champion-analytics"], queryFn: getChampionAnalytics });

  const series = [
    { color: "var(--ember)", data: engagementQ.data?.visits.map((v) => v.value) ?? [] },
    { color: "var(--indigo)", data: engagementQ.data?.signups.map((v) => v.value) ?? [] },
    { color: "var(--moss)", data: socialQ.data?.reviewVolume.map((v) => v.value) ?? [] },
  ];

  const donutSegs =
    socialQ.data?.vibeReactions.slice(0, 6).map((v, i) => ({
      label: v.name,
      value: v.value,
      color: v.color || VIBE_COLORS[i % VIBE_COLORS.length],
    })) ?? [];
  const donutTotal = donutSegs.reduce((s, x) => s + x.value, 0);

  const maxCat = Math.max(1, ...(catalogQ.data?.byCategory.map((c) => c.value) ?? [1]));
  const maxRating = Math.max(1, ...(catalogQ.data?.ratingDistribution.map((r) => r.value) ?? [1]));
  const candidates = championQ.data?.candidates.filter((c) => c.weekNumber === championQ.data?.candidates[0]?.weekNumber) ?? [];
  const maxScore = Math.max(1, ...candidates.map((c) => c.score));

  return (
    <>
      <Topbar crumbs={[{ label: "Operate" }, { label: "Advanced Analytics", bold: true }]} showSearch={false}>
        <div className="seg">
          {RANGES.map((r) => (
            <button key={r.id} className={r.id === range.id ? "active" : ""} onClick={() => setRange(r)}>
              {r.label}
            </button>
          ))}
        </div>
      </Topbar>
      <MainScroll>
        <PageHead title="The city, in numbers" sub={`Discovery, engagement, and catalog quality · ${range.label} window`}>
          <span className="pill info">
            <span className="dot" /> Live data
          </span>
        </PageHead>

        <div className="grid stat-row" style={{ marginBottom: 16 }}>
          <div className="card kpi">
            <div className="lab">Daily active (visits)</div>
            <div className="val">{engagementQ.isLoading ? "…" : formatNumber(engagementQ.data?.dau)}</div>
            <div className="delta up">last 24h</div>
          </div>
          <div className="card kpi">
            <div className="lab">Weekly active (visits)</div>
            <div className="val">{engagementQ.isLoading ? "…" : formatNumber(engagementQ.data?.wau)}</div>
            <div className="delta up">last 7d</div>
          </div>
          <div className="card kpi">
            <div className="lab">Catalog size</div>
            <div className="val">{catalogQ.isLoading ? "…" : formatNumber(catalogQ.data?.totalSpots)}</div>
            <div className="delta up">{catalogQ.data?.pendingCount ?? 0} pending</div>
          </div>
          <div className="card kpi">
            <div className="lab">Signups in range</div>
            <div className="val">
              {engagementQ.isLoading ? "…" : formatNumber(engagementQ.data?.signups.reduce((s, x) => s + x.value, 0))}
            </div>
            <div className="delta up">{range.label}</div>
          </div>
        </div>

        <div className="grid big-chart" style={{ marginBottom: 16 }}>
          <div className="card chart-card">
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
              <h3 style={{ fontSize: 15 }}>Visits, signups & reviews</h3>
              <div className="chart-legend">
                <span className="lg">
                  <i style={{ background: "var(--ember)" }} />Visits
                </span>
                <span className="lg">
                  <i style={{ background: "var(--indigo)" }} />Signups
                </span>
                <span className="lg">
                  <i style={{ background: "var(--moss)" }} />Reviews
                </span>
              </div>
            </div>
            {engagementQ.isLoading ? <CardSkeleton rows={2} /> : <MultiLine series={series} />}
          </div>
          <div className="card chart-card">
            <h3 style={{ fontSize: 15, marginBottom: 14 }}>Vibe mix</h3>
            {socialQ.isLoading ? (
              <CardSkeleton rows={2} />
            ) : donutSegs.length ? (
              <>
                <div className="row" style={{ justifyContent: "center", marginBottom: 14 }}>
                  <Donut segments={donutSegs} size={150} stroke={22} center={formatNumber(donutTotal)} sub="reactions" />
                </div>
                <div>
                  {donutSegs.map((v) => (
                    <div
                      className="row"
                      key={v.label}
                      style={{ justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid var(--border)" }}
                    >
                      <span className="row" style={{ gap: 8, fontSize: 12.5 }}>
                        <i style={{ width: 9, height: 9, borderRadius: 3, background: v.color, display: "inline-block" }} />
                        {v.label}
                      </span>
                      <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>
                        {donutTotal ? Math.round((v.value / donutTotal) * 100) : 0}%
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="muted" style={{ fontSize: 12.5 }}>No vibe reactions yet.</p>
            )}
          </div>
        </div>

        <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 16 }}>
          <div className="card pad">
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>Spots by category</h3>
            <p className="muted" style={{ fontSize: 12.5, marginBottom: 14 }}>Catalog composition across the city</p>
            {catalogQ.isLoading ? (
              <CardSkeleton rows={3} />
            ) : (
              catalogQ.data?.byCategory
                .sort((a, b) => b.value - a.value)
                .map((c) => (
                  <div className="dist-row" key={c.category}>
                    <span className="nm">{categoryLabel(c.category)}</span>
                    <div className="bar bar-track" style={{ height: 8 }}>
                      <div className="bar-fill" style={{ width: `${(c.value / maxCat) * 100}%` }} />
                    </div>
                    <span className="v">{c.value}</span>
                  </div>
                ))
            )}
          </div>
          <div className="card pad">
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>Rating distribution</h3>
            <p className="muted" style={{ fontSize: 12.5, marginBottom: 14 }}>Average rating buckets across all spots</p>
            {catalogQ.isLoading ? (
              <CardSkeleton rows={3} />
            ) : (
              catalogQ.data?.ratingDistribution.map((r) => (
                <div className="dist-row" key={r.label}>
                  <span className="nm">{r.label} ★</span>
                  <div className="bar bar-track" style={{ height: 8 }}>
                    <div className="bar-fill" style={{ width: `${(r.value / maxRating) * 100}%`, background: "var(--gold)" }} />
                  </div>
                  <span className="v">{r.value}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card pad">
          <h3 style={{ fontSize: 15, marginBottom: 4 }}>This week’s champion candidates</h3>
          <p className="muted" style={{ fontSize: 12.5, marginBottom: 14 }}>Ranked by momentum score</p>
          {championQ.isLoading ? (
            <CardSkeleton rows={3} />
          ) : candidates.length ? (
            candidates.map((c, i) => (
              <div className="lb-row" key={c.spotId}>
                <span className="lb-rank">{i + 1}</span>
                <div className="lb-bar">
                  <div className="lb-name">{c.title ?? c.spotId}</div>
                  <div className="bar-track" style={{ height: 6 }}>
                    <div
                      className="bar-fill"
                      style={{ width: `${(c.score / maxScore) * 100}%`, background: i === 0 ? "var(--gold)" : "var(--ember)" }}
                    />
                  </div>
                </div>
                <span className="lb-val">{c.score.toFixed(1)}</span>
              </div>
            ))
          ) : (
            <p className="muted" style={{ fontSize: 12.5 }}>No ranked candidates yet — run the weekly rank job.</p>
          )}
        </div>
      </MainScroll>
    </>
  );
}
