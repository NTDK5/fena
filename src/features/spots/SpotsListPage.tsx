import { useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { listSpots, searchSpots } from "@/api/spots";
import { getOverview, getCategories } from "@/api/admin";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { categoryLabel, duotoneFor, formatNumber } from "@/lib/format";
import { hasPermission, canEditSpotRecord } from "@/lib/permissions";
import { useAuthStore } from "@/app/authStore";
import type { SpotCategory, SpotStatus } from "@/types";
import { SPOT_CATEGORIES, SPOT_STATUSES } from "./constants";
import {
  SpotCategoryCell,
  SpotEditorsPickCell,
  SpotStatusCell,
} from "./components/SpotRowControls";

export function SpotsListPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.user);
  const canApprove = hasPermission(authUser, "spots.approve");
  const canWrite = hasPermission(authUser, "spots.write");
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
  const catsQ = useQuery({
    queryKey: ["admin-categories"],
    queryFn: getCategories,
    staleTime: 1000 * 60 * 5,
  });
  const categoryFilterOptions =
    catsQ.data?.map((c) => ({ slug: c.slug, label: c.label })) ??
    SPOT_CATEGORIES.map((c) => ({ slug: c, label: categoryLabel(c) }));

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
        {canWrite ? (
          <button className="btn primary sm" onClick={() => navigate("/spots/new")}>
            + New spot
          </button>
        ) : null}
      </Topbar>
      <MainScroll>
        <PageHead
          title="Spots"
          sub="Filter, search, and manage listings inline — status, category, and editor’s pick without leaving the table."
        >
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
            <input
              className="input"
              style={{ maxWidth: 280 }}
              placeholder="Search by name…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select
              className="input"
              style={{ maxWidth: 180 }}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
                setSubmittedQ("");
                setQ("");
              }}
            >
              <option value="">All categories</option>
              {categoryFilterOptions.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              className="input"
              style={{ maxWidth: 160 }}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
                setSubmittedQ("");
                setQ("");
              }}
            >
              <option value="">All statuses</option>
              {SPOT_STATUSES.map((s) => (
                <option key={s} value={s}>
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
                onClick={() => {
                  setQ("");
                  setSubmittedQ("");
                  setCategory("");
                  setStatus("");
                  setPage(1);
                }}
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
                  <th>Editor’s pick</th>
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
                          <div className={`thumb ${duotoneFor(s.category, s.themeKey)}`} />
                        )}
                        <div>
                          <b style={{ fontSize: 13.5 }}>{s.title}</b>
                          <div className="muted" style={{ fontSize: 11.5 }}>
                            {s.address}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <SpotCategoryCell spot={s} />
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <SpotStatusCell spot={s} />
                    </td>
                    <td className="num">{s.ratingAvg?.toFixed(1)} ({s.ratingCount})</td>
                    <td className="num">{formatNumber(s.visitCount)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <SpotEditorsPickCell spot={s} />
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {canEditSpotRecord(authUser, s) ? (
                        <Link className="btn ghost sm" to={`/spots/${s.id}/edit`}>
                          Edit
                        </Link>
                      ) : (
                        <span className="muted" style={{ fontSize: 12 }}>View</span>
                      )}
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
