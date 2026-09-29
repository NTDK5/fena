import { api } from "./client";
import type { PaginationMeta } from "@/types";

export type ExplorerApplicationStatus = "pending" | "approved" | "rejected";

export interface ExplorerApplication {
  id: string;
  userId: string;
  displayName?: string | null;
  city?: string | null;
  message?: string | null;
  status: ExplorerApplicationStatus;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  rejectReason?: string | null;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    profileImage?: string | null;
  };
}

export interface ExplorerApplicationsResponse {
  data: ExplorerApplication[];
  meta: PaginationMeta & { pendingCount: number };
}

export async function listExplorerApplications(params?: {
  status?: ExplorerApplicationStatus;
  page?: number;
  limit?: number;
}) {
  const { data } = await api.get<ExplorerApplicationsResponse>(
    "/admin/explorer-applications",
    { params }
  );
  return data;
}

export async function reviewExplorerApplication(
  id: string,
  payload: { action: "approve" | "reject"; rejectReason?: string }
) {
  const { data } = await api.patch<ExplorerApplication>(
    `/admin/explorer-applications/${id}`,
    payload
  );
  return data;
}

export async function getPendingExplorerCount() {
  const { meta } = await listExplorerApplications({ status: "pending", limit: 1 });
  return meta.pendingCount;
}
