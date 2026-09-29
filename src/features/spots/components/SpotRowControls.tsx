import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteRejectedSpot,
  patchSpotCategory,
  patchSpotListingStatus,
  setEditorsPick,
  updateSpotStatus,
} from "@/api/spots";
import { getCategories } from "@/api/admin";
import { extractErrorMessage } from "@/api/client";
import { useToast } from "@/components/ui/Toast";
import { categoryLabel } from "@/lib/format";
import { hasPermission, canEditSpotRecord } from "@/lib/permissions";
import { useAuthStore } from "@/app/authStore";
import type { Spot, SpotCategory, SpotStatus } from "@/types";
import { SPOT_CATEGORIES, SPOT_STATUSES } from "../constants";
import { RejectSpotModal } from "./RejectSpotModal";

function useSpotMutations(spot: Spot) {
  const qc = useQueryClient();
  const { toast } = useToast();

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["spots"] });
    qc.invalidateQueries({ queryKey: ["spot", spot.id] });
    qc.invalidateQueries({ queryKey: ["overview"] });
    qc.invalidateQueries({ queryKey: ["editors-picks"] });
  };

  const categoryMut = useMutation({
    mutationFn: (category: SpotCategory) => patchSpotCategory(spot.id, category),
    onSuccess: () => {
      toast("Category updated");
      invalidate();
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const statusMut = useMutation({
    mutationFn: (status: SpotStatus) => {
      if (status === "approved" || status === "rejected") {
        return updateSpotStatus(spot.id, status);
      }
      return patchSpotListingStatus(spot.id, status);
    },
    onSuccess: () => {
      toast("Status updated");
      invalidate();
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const rejectMut = useMutation({
    mutationFn: (rejectReason?: string) => updateSpotStatus(spot.id, "rejected", rejectReason),
    onSuccess: () => {
      toast("Spot rejected");
      invalidate();
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const pickMut = useMutation({
    mutationFn: ({ isPick, weeklyRank }: { isPick: boolean; weeklyRank?: number | null }) =>
      setEditorsPick(spot.id, isPick, weeklyRank),
    onSuccess: () => {
      toast("Editor’s pick updated");
      invalidate();
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const deleteMut = useMutation({
    mutationFn: () => deleteRejectedSpot(spot.id),
    onSuccess: () => {
      toast("Rejected spot deleted");
      invalidate();
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const busy =
    categoryMut.isPending ||
    statusMut.isPending ||
    rejectMut.isPending ||
    pickMut.isPending ||
    deleteMut.isPending;

  return { categoryMut, statusMut, rejectMut, pickMut, deleteMut, busy };
}

export function SpotCategoryCell({ spot }: { spot: Spot }) {
  const authUser = useAuthStore((s) => s.user);
  const canWrite = canEditSpotRecord(authUser, spot);
  const { categoryMut, busy } = useSpotMutations(spot);
  const catsQ = useQuery({
    queryKey: ["admin-categories"],
    queryFn: getCategories,
    staleTime: 1000 * 60 * 5,
  });
  const options = (catsQ.data?.filter((c) => c.active).map((c) => c.slug) ?? SPOT_CATEGORIES).slice();
  if (spot.category && !options.includes(spot.category)) {
    options.unshift(spot.category);
  }

  if (!canWrite) {
    return (
      <span className="pill" style={{ padding: "2px 9px" }}>
        {categoryLabel(spot.category)}
      </span>
    );
  }

  return (
    <select
      className="input"
      style={{ fontSize: 12, padding: "6px 8px", minWidth: 130 }}
      value={spot.category}
      disabled={busy}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => categoryMut.mutate(e.target.value as SpotCategory)}
    >
      {options.map((c) => {
        const label =
          catsQ.data?.find((row) => row.slug === c)?.label ?? categoryLabel(c);
        return (
          <option key={c} value={c}>
            {label}
          </option>
        );
      })}
    </select>
  );
}

export function SpotStatusCell({ spot }: { spot: Spot }) {
  const authUser = useAuthStore((s) => s.user);
  const canApprove = hasPermission(authUser, "spots.approve");
  const { statusMut, rejectMut, deleteMut, busy } = useSpotMutations(spot);
  const [rejectOpen, setRejectOpen] = useState(false);

  const onStatusChange = (next: SpotStatus) => {
    if (next === spot.status) return;
    if (next === "rejected") {
      setRejectOpen(true);
      return;
    }
    statusMut.mutate(next);
  };

  if (!canApprove) {
    const cls = spot.status === "approved" ? "ok" : spot.status === "rejected" ? "danger" : "warn";
    return (
      <span className={`pill ${cls}`} style={{ padding: "2px 9px" }}>
        <span className="dot" /> {spot.status ?? "approved"}
      </span>
    );
  }

  return (
    <>
      <div className="col" style={{ gap: 6, minWidth: 120 }} onClick={(e) => e.stopPropagation()}>
        <select
          className="input"
          style={{ fontSize: 12, padding: "6px 8px" }}
          value={spot.status ?? "approved"}
          disabled={busy}
          onChange={(e) => onStatusChange(e.target.value as SpotStatus)}
        >
          {SPOT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {spot.status === "rejected" && (
          <button
            type="button"
            className="btn sm danger"
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  `Delete rejected spot “${spot.title}”? This permanently removes the listing and cannot be undone.`,
                )
              ) {
                deleteMut.mutate();
              }
            }}
          >
            Delete
          </button>
        )}
      </div>
      {rejectOpen && (
        <RejectSpotModal
          spotTitle={spot.title}
          pending={rejectMut.isPending}
          onClose={() => setRejectOpen(false)}
          onConfirm={(reason) => {
            rejectMut.mutate(reason, { onSuccess: () => setRejectOpen(false) });
          }}
        />
      )}
    </>
  );
}

export function SpotEditorsPickCell({ spot }: { spot: Spot }) {
  const authUser = useAuthStore((s) => s.user);
  const canCurate = hasPermission(authUser, "curation.manage");
  const { pickMut, busy } = useSpotMutations(spot);
  const [rankDraft, setRankDraft] = useState(spot.weeklyRank?.toString() ?? "");

  if (!canCurate) {
    return spot.isEditorsPick ? (
      <span className="pill ember" style={{ padding: "2px 9px" }}>
        ★ {spot.weeklyRank ?? "—"}
      </span>
    ) : (
      <span className="faint">—</span>
    );
  }

  return (
    <div className="row" style={{ gap: 8, alignItems: "center" }} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className={`toggle ${spot.isEditorsPick ? "on" : ""}`}
        disabled={busy}
        aria-label="Toggle editor's pick"
        onClick={() =>
          pickMut.mutate({
            isPick: !spot.isEditorsPick,
            weeklyRank: spot.isEditorsPick ? null : spot.weeklyRank ?? null,
          })
        }
      />
      {spot.isEditorsPick ? (
        <input
          className="input"
          style={{ width: 52, padding: "4px 6px", fontSize: 12 }}
          inputMode="numeric"
          placeholder="#"
          value={rankDraft}
          disabled={busy}
          onChange={(e) => setRankDraft(e.target.value)}
          onBlur={() => {
            const n = rankDraft.trim() ? Number(rankDraft) : null;
            if (n === spot.weeklyRank) return;
            pickMut.mutate({ isPick: true, weeklyRank: Number.isFinite(n) ? n : null });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
      ) : (
        <span className="faint" style={{ fontSize: 12 }}>Off</span>
      )}
    </div>
  );
}
