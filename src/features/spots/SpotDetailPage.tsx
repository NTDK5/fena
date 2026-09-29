import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteRejectedSpot, getSpot, setEditorsPick, updateSpotStatus } from "@/api/spots";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import { categoryLabel, duotoneFor, formatNumber } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { useAuthStore } from "@/app/authStore";
import { WEEKDAY_LABELS, WEEKDAYS, type Weekday } from "./constants";
import { RejectSpotModal } from "./components/RejectSpotModal";

export function SpotDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();
  const authUser = useAuthStore((s) => s.user);
  const canApprove = hasPermission(authUser, "spots.approve");
  const canCurate = hasPermission(authUser, "curation.manage");
  const [rejectOpen, setRejectOpen] = useState(false);

  const spotQ = useQuery({ queryKey: ["spot", id], queryFn: () => getSpot(id!), enabled: Boolean(id) });

  const pickMut = useMutation({
    mutationFn: (isPick: boolean) => setEditorsPick(id!, isPick, isPick ? spotQ.data?.weeklyRank ?? null : null),
    onSuccess: () => {
      toast("Editor’s pick updated");
      qc.invalidateQueries({ queryKey: ["spot", id] });
      qc.invalidateQueries({ queryKey: ["editors-picks"] });
      qc.invalidateQueries({ queryKey: ["spots"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const delMut = useMutation({
    mutationFn: () => deleteRejectedSpot(id!),
    onSuccess: () => {
      toast("Rejected spot deleted");
      qc.invalidateQueries({ queryKey: ["spots"] });
      navigate("/spots");
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const statusMut = useMutation({
    mutationFn: (status: "approved" | "rejected") => updateSpotStatus(id!, status),
    onSuccess: (_, status) => {
      toast(status === "approved" ? "Spot is live on FENA" : "Spot rejected");
      setRejectOpen(false);
      qc.invalidateQueries({ queryKey: ["spot", id] });
      qc.invalidateQueries({ queryKey: ["spots"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const rejectMut = useMutation({
    mutationFn: (rejectReason?: string) => updateSpotStatus(id!, "rejected", rejectReason),
    onSuccess: () => {
      toast("Spot rejected");
      setRejectOpen(false);
      qc.invalidateQueries({ queryKey: ["spot", id] });
      qc.invalidateQueries({ queryKey: ["spots"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const s = spotQ.data;

  return (
    <>
      <Topbar crumbs={[{ label: "Spots" }, { label: s?.title ?? "Spot", bold: true }]} showSearch={false}>
        {s && (
          <>
            <Link className="btn sm" to={`/spots/${s.id}/edit`}>
              Edit
            </Link>
            {canApprove && s.status === "rejected" && (
              <button
                className="btn sm danger"
                disabled={delMut.isPending}
                onClick={() => {
                  if (
                    confirm(
                      `Delete rejected spot “${s.title}”? This permanently removes the listing and cannot be undone.`,
                    )
                  ) {
                    delMut.mutate();
                  }
                }}
              >
                Delete
              </button>
            )}
          </>
        )}
      </Topbar>
      <MainScroll>
        {spotQ.isError ? (
          <ErrorState error={spotQ.error} onRetry={() => spotQ.refetch()} />
        ) : !s ? (
          <CardSkeleton rows={6} />
        ) : (
          <>
            <PageHead
              title={s.title}
              sub={`${s.address} · ${s.credit?.kind === "explorer" ? `Discovered by ${s.credit.label}` : "Fena editor"}`}
            >
              <span className={`pill ${s.status === "approved" ? "ok" : s.status === "rejected" ? "danger" : "warn"}`}>
                <span className="dot" /> {s.status ?? "approved"}
              </span>
            </PageHead>

            <div className="grid" style={{ gridTemplateColumns: "1.5fr 1fr", alignItems: "start" }}>
              <div className="col" style={{ gap: 16 }}>
                <div className="card" style={{ overflow: "hidden" }}>
                  {s.images?.length ? (
                    <div className="row" style={{ gap: 0, flexWrap: "wrap" }}>
                      {s.images.map((src, i) => (
                        <img key={i} src={src} alt="" style={{ width: "50%", height: 160, objectFit: "cover" }} />
                      ))}
                    </div>
                  ) : (
                    <div className={duotoneFor(s.category)} style={{ height: 200 }} />
                  )}
                  <div style={{ padding: 18 }}>
                    <p style={{ fontSize: 14, lineHeight: 1.6 }}>{s.description}</p>
                    {s.tags?.length ? (
                      <div className="row" style={{ gap: 6, flexWrap: "wrap", marginTop: 12 }}>
                        {s.tags.map((t) => (
                          <span key={t} className="pill" style={{ padding: "2px 9px", fontSize: 11 }}>
                            #{t}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    {s.features?.length ? (
                      <div className="row" style={{ gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                        {s.features.map((f) => (
                          <span key={f} className="pill ok" style={{ padding: "2px 9px", fontSize: 11 }}>
                            {f}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="card pad">
                  <h3 style={{ fontSize: 15, marginBottom: 12 }}>Details</h3>
                  <DetailRow label="Category" value={categoryLabel(s.category)} />
                  <DetailRow label="Price range" value={s.priceRange} />
                  <DetailRow label="Best time" value={s.bestTime || "—"} />
                  <DetailRow label="Coordinates" value={s.lat && s.lng ? `${s.lat}, ${s.lng}` : "—"} />
                  <DetailRow label="Website" value={s.website || "—"} />
                  <DetailRow label="Instagram" value={s.instagram || "—"} />
                  <DetailRow label="Facebook" value={s.facebook || "—"} />
                  <DetailRow label="Twitter / X" value={s.twitter || "—"} />
                  <DetailRow label="Phone" value={s.phone || "—"} />
                  <DetailRow label="Email" value={s.email || "—"} />
                  <DetailRow label="Created" value={new Date(s.createdAt).toLocaleDateString()} />
                  <DetailRow label="Updated" value={new Date(s.updatedAt).toLocaleDateString()} />
                </div>

                {s.hours && Object.keys(s.hours).length > 0 && (
                  <div className="card pad">
                    <h3 style={{ fontSize: 15, marginBottom: 12 }}>Opening hours</h3>
                    {WEEKDAYS.map((day) => {
                      const hours = s.hours?.[day as Weekday];
                      return (
                        <DetailRow
                          key={day}
                          label={WEEKDAY_LABELS[day as Weekday]}
                          value={
                            hours === null
                              ? "Closed"
                              : hours
                                ? `${hours[0]}:00 – ${hours[1]}:00`
                                : "—"
                          }
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="col" style={{ gap: 16 }}>
                {canApprove && (
                  <div className="card pad">
                    <h3 style={{ fontSize: 15, marginBottom: 6 }}>Moderation</h3>
                    <p className="muted" style={{ fontSize: 12.5, marginBottom: 12 }}>
                      {s.status === "pending"
                        ? "Owner-submitted spot awaiting approval."
                        : s.status === "rejected"
                          ? "This listing was rejected. Delete it or edit and re-approve."
                          : "Approved listing — reject to hide from the public app."}
                    </p>
                    <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                      {s.status !== "approved" && (
                        <button
                          className="btn sm primary"
                          disabled={statusMut.isPending}
                          onClick={() => statusMut.mutate("approved")}
                        >
                          Approve listing
                        </button>
                      )}
                      {s.status !== "rejected" && (
                        <button
                          className="btn sm danger"
                          disabled={statusMut.isPending || rejectMut.isPending}
                          onClick={() => setRejectOpen(true)}
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {canApprove && s.status === "rejected" && (
                  <div className="card pad">
                    <h3 style={{ fontSize: 15, marginBottom: 6 }}>Rejected listing</h3>
                    <p className="muted" style={{ fontSize: 12.5, marginBottom: 12 }}>
                      Permanently delete this rejected spot from the catalog.
                    </p>
                    <button
                      className="btn sm danger"
                      disabled={delMut.isPending}
                      onClick={() => {
                        if (
                          confirm(
                            `Delete “${s.title}”? This permanently removes the listing and cannot be undone.`,
                          )
                        ) {
                          delMut.mutate();
                        }
                      }}
                    >
                      Delete permanently
                    </button>
                  </div>
                )}

                <div className="card pad">
                  <h3 style={{ fontSize: 15, marginBottom: 12 }}>Metrics</h3>
                  <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <Metric label="Rating" value={`${s.ratingAvg?.toFixed(1)} ★`} sub={`${s.ratingCount} reviews`} />
                    <Metric label="Visits" value={formatNumber(s.visitCount)} sub="total stamped" />
                    <Metric label="Weekly rank" value={s.weeklyRank ? `#${s.weeklyRank}` : "—"} sub="editor’s picks" />
                    <Metric label="Champion" value={s.weeklyChampionAt ? "Yes" : "No"} sub="weekly champion" />
                  </div>
                </div>

                {canCurate && (
                  <div className="card pad">
                    <h3 style={{ fontSize: 15, marginBottom: 6 }}>Curation</h3>
                    <div className="row" style={{ justifyContent: "space-between", marginTop: 10 }}>
                      <div>
                        <b style={{ fontSize: 13.5, display: "block" }}>Editor’s pick</b>
                        <span className="muted" style={{ fontSize: 12 }}>Show in the Home picks rail</span>
                      </div>
                      <button
                        type="button"
                        className={`toggle ${s.isEditorsPick ? "on" : ""}`}
                        disabled={pickMut.isPending}
                        onClick={() => pickMut.mutate(!s.isEditorsPick)}
                      />
                    </div>
                    <Link className="btn sm" to="/curation" style={{ width: "100%", marginTop: 14 }}>
                      Open curation desk
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </MainScroll>

      {rejectOpen && s && (
        <RejectSpotModal
          spotTitle={s.title}
          pending={rejectMut.isPending}
          onClose={() => setRejectOpen(false)}
          onConfirm={(reason) => rejectMut.mutate(reason)}
        />
      )}
    </>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="row" style={{ justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
      <span className="muted" style={{ fontSize: 12.5 }}>
        {label}
      </span>
      <span style={{ fontSize: 13, textAlign: "right", maxWidth: "60%", overflow: "hidden", textOverflow: "ellipsis" }}>{value}</span>
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="card" style={{ padding: 12 }}>
      <div className="muted" style={{ fontSize: 11.5 }}>{label}</div>
      <div style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 22, color: "var(--ink)", margin: "4px 0 2px" }}>{value}</div>
      <div className="faint" style={{ fontSize: 11 }}>{sub}</div>
    </div>
  );
}
