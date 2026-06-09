import { useState } from "react";
import { useQuery, keepPreviousData, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { deleteRejectedSpot, listSpots, searchSpots, updateSpotStatus } from "@/api/spots";
import { getOverview } from "@/api/admin";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import { categoryLabel, duotoneFor, formatNumber } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { useAuthStore } from "@/app/authStore";
import type { SpotCategory, SpotStatus } from "@/types";

const CATEGORIES: SpotCategory[] = [
  "photo_spot", "activity", "gallery", "workspace", "restaurant",
  "art", "sports", "entertainment", "nature", "culture", "nightlife",
];
const STATUSES: SpotStatus[] = ["pending", "approved", "rejected"];

function StatusPill({ status }: { status?: SpotStatus | null }) {
  const cls = status === "approved" ? "ok" : status === "rejected" ? "danger" : "warn";
  return (
    <span className={`pill ${cls}`} style={{ padding: "2px 9px" }}>
      <span className="dot" /> {status ?? "approved"}
    </span>
  );
}

export function SpotsListPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const authUser = useAuthStore((s) => s.user);
  const canApprove = hasPermission(authUser, "spots.approve");
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState(initialQ);
  const [submittedQ, setSubmittedQ] = useState(initialQ);

  const isSearch = submittedQ.trim().length > 0;

  const overviewQ = useQuery({
    queryKey: ["overview"],
    queryFn: getOverview,
    enabled: canApprove,
    select: (d) => d.kpis.pendingSpots ?? 0,
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "approved" | "rejected" }) =>
      updateSpotStatus(id, status),
    onSuccess: (_, vars) => {
      toast(vars.status === "approved" ? "Spot approved" : "Spot rejected");
      qc.invalidateQueries({ queryKey: ["spots"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteRejectedSpot(id),
    onSuccess: () => {
      toast("Rejected spot deleted");
      qc.invalidateQueries({ queryKey: ["spots"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const listQ = useQuery({
    queryKey: ["spots", { page, category, status }],
    queryFn: () => listSpots({ page, limit: 20, category: category || undefined, status: status || undefined }),
    placeholderData: keepPreviousData,
    enabled: !isSearch,
  });

  const searchQ = useQuery({
    queryKey: ["spot-search", submittedQ],
    queryFn: () => searchSpots(submittedQ),
    enabled: isSearch,
  });

  const spots = isSearch ? searchQ.data?.data ?? [] : listQ.data?.spots ?? [];
  const meta = isSearch ? searchQ.data?.meta : listQ.data?.meta;
  const loading = isSearch ? searchQ.isLoading : listQ.isLoading;
  const error = isSearch ? searchQ.error : listQ.error;
  const isError = isSearch ? searchQ.isError : listQ.isError;

  return (
    <>
      <Topbar crumbs={[{ label: "Catalog" }, { label: "Spots", bold: true }]} showSearch={false}>
        <button className="btn primary sm" onClick={() => navigate("/spots/new")}>
          + New spot
        </button>
      </Topbar>
      <MainScroll>
        <PageHead title="Spots" sub="The full catalog. Filter, search, and curate every place in the field guide.">
          {meta && <span className="pill">{formatNumber(meta.total)} total</span>}
        </PageHead>

        <div className="card pad" style={{ marginBottom: 16 }}>
          <div className="row" style={{ gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
            {canApprove && (
              <button
                className={`btn sm ${status === "pending" ? "primary" : ""}`}
                onClick={() => {
                  setStatus(status === "pending" ? "" : "pending");
                  setPage(1);
                  setSubmittedQ("");
                  setQ("");
                }}
              >
                Pending review
                {overviewQ.data ? (
                  <span className="badge" style={{ marginLeft: 6 }}>
                    {overviewQ.data}
                  </span>
                ) : null}
              </button>
            )}
          </div>
          <form
            className="row"
            style={{ gap: 10, flexWrap: "wrap" }}
            onSubmit={(e) => {
              e.preventDefault();
              setSubmittedQ(q);
              setPage(1);
            }}
          >
            <input className="input" style={{ maxWidth: 280 }} placeholder="Search by name…" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="input" style={{ maxWidth: 180 }} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); setSubmittedQ(""); setQ(""); }}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {categoryLabel(c)}
                </option>
              ))}
            </select>
            <select className="input" style={{ maxWidth: 160 }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); setSubmittedQ(""); setQ(""); }}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s} style={{ textTransform: "capitalize" }}>
                  {s}
                </option>
              ))}
            </select>
            <button className="btn sm" type="submit">
              Search
            </button>
            {(isSearch || category || status) && (
              <button
                className="btn ghost sm"
                type="button"
                onClick={() => { setQ(""); setSubmittedQ(""); setCategory(""); setStatus(""); setPage(1); }}
              >
                Clear
              </button>
            )}
          </form>
        </div>

        {isError ? (
          <ErrorState error={error} />
        ) : loading ? (
          <CardSkeleton rows={6} />
        ) : spots.length === 0 ? (
          <EmptyState title="No spots found" message="Try a different filter or add a new spot." />
        ) : (
          <div className="card" style={{ overflowX: "auto" }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Spot</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th className="num">Rating</th>
                  <th className="num">Visits</th>
                  <th>Pick</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {spots.map((s) => (
                  <tr key={s.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/spots/${s.id}`)}>
                    <td>
                      <div className="row" style={{ gap: 11 }}>
                        {s.thumbnail ? (
                          <img className="thumb" src={s.thumbnail} alt="" />
                        ) : (
                          <div className={`thumb ${duotoneFor(s.category)}`} />
                        )}
                        <div>
                          <b style={{ fontSize: 13.5 }}>{s.title}</b>
                          <div className="muted" style={{ fontSize: 11.5 }}>
                            {s.address}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="pill" style={{ padding: "2px 9px" }}>
                        {categoryLabel(s.category)}
                      </span>
                    </td>
                    <td>
                      <StatusPill status={s.status} />
                    </td>
                    <td className="num">{s.ratingAvg?.toFixed(1)} ({s.ratingCount})</td>
                    <td className="num">{formatNumber(s.visitCount)}</td>
                    <td>{s.isEditorsPick ? <span className="pill ember" style={{ padding: "2px 9px" }}>★ {s.weeklyRank ?? "—"}</span> : <span className="faint">—</span>}</td>
                    <td>
                      <div className="row" style={{ gap: 6 }} onClick={(e) => e.stopPropagation()}>
                        {canApprove && s.status === "pending" && (
                          <>
                            <button
                              className="btn sm primary"
                              disabled={statusMut.isPending}
                              onClick={() => statusMut.mutate({ id: s.id, status: "approved" })}
                            >
                              Approve
                            </button>
                            <button
                              className="btn sm danger"
                              disabled={statusMut.isPending}
                              onClick={() => statusMut.mutate({ id: s.id, status: "rejected" })}
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {canApprove && s.status === "rejected" && (
                          <button
                            className="btn sm danger"
                            disabled={deleteMut.isPending}
                            onClick={() => {
                              if (
                                confirm(
                                  `Delete rejected spot “${s.title}”? This permanently removes the listing and cannot be undone.`,
                                )
                              ) {
                                deleteMut.mutate(s.id);
                              }
                            }}
                          >
                            Delete
                          </button>
                        )}
                        <Link className="btn ghost sm" to={`/spots/${s.id}/edit`}>
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!isSearch && meta && meta.totalPages > 1 && (
          <div className="row" style={{ justifyContent: "center", gap: 12, marginTop: 18 }}>
            <button className="btn sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              ← Prev
            </button>
            <span className="mono" style={{ fontSize: 12 }}>
              Page {meta.page} / {meta.totalPages}
            </span>
            <button className="btn sm" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
              Next →
            </button>
          </div>
        )}
      </MainScroll>
    </>
  );
}
