import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getReviews, moderateReview, type ReviewQueueParams } from "@/api/admin";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import { avatarColor, categoryLabel, initials, timeAgo } from "@/lib/format";
import type { ModerationStatus } from "@/types";
import "./moderation.css";

type Filter = "pending" | "lowrating" | "approved" | "hidden";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "pending", label: "Pending" },
  { id: "lowrating", label: "1–2 ★" },
  { id: "approved", label: "Approved" },
  { id: "hidden", label: "Hidden" },
];

function Stars({ n }: { n: number }) {
  return (
    <span className="rc-stars">
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={i < n ? "" : "off"}>
          ★
        </span>
      ))}
    </span>
  );
}

export function ModerationPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Filter>("pending");
  const [sort, setSort] = useState<"newest" | "lowest">("newest");

  const params: ReviewQueueParams =
    filter === "lowrating"
      ? { status: "pending", lowrating: true, sort, limit: 50 }
      : { status: filter, sort, limit: 50 };

  const reviewsQ = useQuery({ queryKey: ["reviews", params], queryFn: () => getReviews(params) });

  const mutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "approve" | "hide" | "remove" }) =>
      moderateReview(id, action),
    onSuccess: (_d, vars) => {
      const labels = { approve: "Approved & published", hide: "Hidden from app", remove: "Removed" };
      toast(labels[vars.action]);
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["moderation-count"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const counts = reviewsQ.data?.meta.counts;
  const list = reviewsQ.data?.data ?? [];

  return (
    <>
      <Topbar crumbs={[{ label: "Catalog" }, { label: "Reviews & Moderation", bold: true }]} showSearch={false}>
        <span className="pill danger">
          <span className="dot" /> {counts?.pending ?? 0} open
        </span>
      </Topbar>
      <MainScroll>
        <PageHead title="Moderation queue" sub="Keep the field guide trustworthy. Approve, hide, or remove community reviews.">
          <div className="seg">
            <button className={sort === "newest" ? "active" : ""} onClick={() => setSort("newest")}>
              Newest
            </button>
            <button className={sort === "lowest" ? "active" : ""} onClick={() => setSort("lowest")}>
              Lowest rating
            </button>
          </div>
        </PageHead>

        <div className="mod-grid">
          <div>
            <div className="filters">
              {FILTERS.map((f) => (
                <button key={f.id} className={`pill ${filter === f.id ? "active" : ""}`} onClick={() => setFilter(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>

            {reviewsQ.isError ? (
              <ErrorState error={reviewsQ.error} onRetry={() => reviewsQ.refetch()} />
            ) : reviewsQ.isLoading ? (
              <>
                <CardSkeleton rows={4} />
                <div style={{ height: 12 }} />
                <CardSkeleton rows={4} />
              </>
            ) : list.length === 0 ? (
              <EmptyState title="Queue clear" message="Nothing in this filter. The community’s in good shape tonight." />
            ) : (
              list.map((r) => (
                <div className="card review-card" key={r.id}>
                  <div className="rc-top">
                    <div className="ava" style={{ background: avatarColor(r.user.name) }}>
                      {initials(r.user.name)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <div>
                          <b style={{ fontSize: 13.5 }}>{r.user.name}</b>{" "}
                          <span className="muted" style={{ fontSize: 12 }}>
                            on
                          </span>{" "}
                          <b style={{ fontSize: 13.5 }}>{r.spot?.title ?? "Unknown spot"}</b>
                        </div>
                        <span className="muted mono" style={{ fontSize: 11 }}>
                          {timeAgo(r.createdAt)}
                        </span>
                      </div>
                      <div className="row" style={{ gap: 8, marginTop: 3 }}>
                        <Stars n={r.rating} />
                        {r.spot && (
                          <span className="pill" style={{ padding: "1px 8px" }}>
                            {categoryLabel(r.spot.category)}
                          </span>
                        )}
                        <span className={`pill ${r.moderationStatus === "pending" ? "" : r.moderationStatus === "approved" ? "ok" : "warn"}`} style={{ padding: "1px 8px" }}>
                          {r.moderationStatus}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="rc-body">{r.text}</div>
                  {r.photos.length > 0 && (
                    <div className="rc-photos">
                      {r.photos.map((p, i) => (
                        <img key={i} className="ph" src={p} alt="" />
                      ))}
                    </div>
                  )}
                  {r.tags.length > 0 && (
                    <div className="rc-tags">
                      {r.tags.map((t) => (
                        <span key={t} className="pill" style={{ padding: "2px 9px", fontSize: 11 }}>
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="rc-actions">
                    <button
                      className="btn sm primary"
                      disabled={mutation.isPending}
                      onClick={() => mutation.mutate({ id: r.id, action: "approve" })}
                    >
                      ✓ Approve
                    </button>
                    <button
                      className="btn sm"
                      disabled={mutation.isPending}
                      onClick={() => mutation.mutate({ id: r.id, action: "hide" })}
                    >
                      Hide
                    </button>
                    <button
                      className="btn sm danger"
                      disabled={mutation.isPending}
                      onClick={() => {
                        if (confirm("Remove this review permanently?")) mutation.mutate({ id: r.id, action: "remove" });
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="col" style={{ gap: 16, position: "sticky", top: 84 }}>
            <div className="card">
              <div className="card-head">
                <h3>Queue</h3>
              </div>
              <div style={{ padding: 8 }}>
                {(["pending", "approved", "hidden", "removed"] as ModerationStatus[]).map((s) => (
                  <div className="qfilter" key={s}>
                    <span style={{ textTransform: "capitalize" }}>{s}</span>
                    <span className="c">{counts?.[s] ?? 0}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card pad">
              <h3 style={{ fontSize: 14, marginBottom: 6 }}>Moderation policy</h3>
              <p className="muted" style={{ fontSize: 12, lineHeight: 1.5 }}>
                Hidden reviews stay on the spot record but are invisible in-app. Removed reviews are
                deleted from the database. Approving publishes the review.
              </p>
            </div>
          </div>
        </div>
      </MainScroll>
    </>
  );
}
