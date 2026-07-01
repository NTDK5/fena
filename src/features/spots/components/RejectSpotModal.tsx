import { useState } from "react";
import { Modal } from "@/components/ui/Modal";

export function RejectSpotModal({
  spotTitle,
  pending,
  onClose,
  onConfirm,
}: {
  spotTitle: string;
  pending?: boolean;
  onClose: () => void;
  onConfirm: (rejectReason?: string) => void;
}) {
  const [reason, setReason] = useState("");

  return (
    <Modal
      title="Reject spot"
      onClose={onClose}
      footer={
        <>
          <button className="btn sm" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn sm danger"
            disabled={pending}
            onClick={() => onConfirm(reason.trim() || undefined)}
          >
            {pending ? "Rejecting…" : "Reject spot"}
          </button>
        </>
      }
    >
      <p style={{ fontSize: 13.5, marginBottom: 12 }}>
        Reject <b>{spotTitle}</b>? The owner will be notified. Optionally include a reason.
      </p>
      <label className="field-label">Rejection reason (optional)</label>
      <textarea
        className="input"
        rows={3}
        value={reason}
        placeholder="Missing photos, incorrect address, duplicate listing…"
        onChange={(e) => setReason(e.target.value)}
      />
    </Modal>
  );
}
