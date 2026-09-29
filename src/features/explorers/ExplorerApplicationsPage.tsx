import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listExplorerApplications,
  reviewExplorerApplication,
  type ExplorerApplicationStatus,
} from "@/api/explorersAdmin";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { Modal } from "@/components/ui/Modal";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import { avatarColor, formatNumber, initials } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { useAuthStore } from "@/app/authStore";

const STATUSES: (ExplorerApplicationStatus | "")[] = ["", "pending", "approved", "rejected"];

export function ExplorerApplicationsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canApprove = hasPermission(user, "explorers.approve");

  const [status, setStatus] = useState<ExplorerApplicationStatus | "">("pending");
  const [page, setPage] = useState(1);
  const [rejectModal, setRejectModal] = useState<{ id: string; name: string } | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const appsQ = useQuery({
    queryKey: ["explorer-apps", { status, page }],
    queryFn: () =>
      listExplorerApplications({
        status: status || undefined,
        page,
        limit: 20,
      }),
    enabled: canApprove,
  });

  const reviewMut = useMutation({
    mutationFn: ({
      id,
      action,
      rejectReason: reason,
    }: {
      id: string;
      action: "approve" | "reject";
      rejectReason?: string;
    }) => reviewExplorerApplication(id, { action, rejectReason: reason }),
    onSuccess: (_, vars) => {
      toast(vars.action === "approve" ? "Explorer approved" : "Application rejected");
      qc.invalidateQueries({ queryKey: ["explorer-apps"] });
      qc.invalidateQueries({ queryKey: ["explorer-pending-count"] });
      setRejectModal(null);
      setRejectReason("");
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  if (!canApprove) {
    return (
      <>
        <Topbar crumbs={[{ label: "People" }, { label: "Explorers", bold: true }]} showSearch={false} />
        <MainScroll>
          <PageHead title="Fena Explorers" sub="You don't have permission to review applications." />
        </MainScroll>
      </>
    );
  }

  const rows = appsQ.data?.data ?? [];
  const meta = appsQ.data?.meta;

  return (
    <>
      <Topbar crumbs={[{ label: "People" }, { label: "Explorers", bold: true }]} showSearch={false} />
      <MainScroll>
        <PageHead
          title="Fena Explorer applications"
          sub="People who want a public discoverer profile. Approve to grant listing credit and console spot access."
        >
          {meta && (
            <>
              <span className="pill warn">{formatNumber(meta.pendingCount)} pending</span>
              <span className="pill">{formatNumber(meta.total)} shown</span>
            </>
          )}
        </PageHead>

        <div className="card pad" style={{ marginBottom: 16 }}>
          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            {STATUSES.map((s) => (
              <button
                key={s || "all"}
                className={`btn sm ${status === s ? "primary" : ""}`}
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
              >
                {s || "All"}
              </button>
            ))}
          </div>
        </div>

        {appsQ.isError ? (
          <ErrorState error={appsQ.error} onRetry={() => appsQ.refetch()} />
        ) : appsQ.isLoading ? (
          <CardSkeleton rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState title="No applications" message="Nothing in this queue right now." />
        ) : (
          <div className="card" style={{ overflowX: "auto" }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Display name</th>
                  <th>City</th>
                  <th>Applied</th>
                  <th>Status</th>
                  <th style={{ width: 180 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <div className="ava" style={{ background: avatarColor(a.user?.name ?? "?") }}>
                          {initials(a.user?.name)}
                        </div>
                        <div>
                          <b style={{ fontSize: 13.5 }}>{a.user?.name}</b>
                          <div className="muted" style={{ fontSize: 11.5 }}>
                            {a.user?.email}
                          </div>
                          {a.message ? (
                            <div className="muted" style={{ fontSize: 11.5, marginTop: 4, maxWidth: 280 }}>
                              {a.message}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td>{a.displayName || "—"}</td>
                    <td>{a.city || "—"}</td>
                    <td className="muted">{new Date(a.createdAt).toLocaleDateString()}</td>
                    <td>
                      <span
                        className={`pill ${
                          a.status === "approved" ? "ok" : a.status === "rejected" ? "danger" : "warn"
                        }`}
                        style={{ padding: "2px 9px" }}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td>
                      {a.status === "pending" ? (
                        <div className="row" style={{ gap: 8 }}>
                          <button
                            className="btn sm primary"
                            disabled={reviewMut.isPending}
                            onClick={() => reviewMut.mutate({ id: a.id, action: "approve" })}
                          >
                            Approve
                          </button>
                          <button
                            className="btn sm danger"
                            disabled={reviewMut.isPending}
                            onClick={() =>
                              setRejectModal({ id: a.id, name: a.user?.name ?? "Applicant" })
                            }
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="muted" style={{ fontSize: 12 }}>
                          {a.reviewedAt ? new Date(a.reviewedAt).toLocaleDateString() : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="row" style={{ justifyContent: "center", gap: 10, marginTop: 16 }}>
            <button className="btn sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <span className="muted" style={{ fontSize: 12.5 }}>
              Page {page} of {meta.totalPages}
            </span>
            <button
              className="btn sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        )}
      </MainScroll>

      {rejectModal && (
        <Modal
          title={`Reject ${rejectModal.name ?? "application"}`}
          onClose={() => {
            setRejectModal(null);
            setRejectReason("");
          }}
        >
          <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>
            Optional reason — shown to the applicant. They can re-apply after 7 days.
          </p>
          <textarea
            className="input"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Why this application wasn't approved…"
          />
          <div className="row" style={{ justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
            <button className="btn sm" onClick={() => setRejectModal(null)}>
              Cancel
            </button>
            <button
              className="btn sm danger"
              disabled={reviewMut.isPending}
              onClick={() =>
                reviewMut.mutate({
                  id: rejectModal.id,
                  action: "reject",
                  rejectReason: rejectReason.trim() || undefined,
                })
              }
            >
              Reject application
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
