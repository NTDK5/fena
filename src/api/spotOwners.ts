import { api } from "./client";
import type { PaginationMeta } from "@/types";

export type SpotOwnerApplicationStatus = "pending" | "approved" | "rejected";

export interface SpotOwnerApplication {
  id: string;
  userId: string;
  businessName?: string | null;
  message?: string | null;
  status: SpotOwnerApplicationStatus;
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

export interface SpotOwnerApplicationsResponse {
  data: SpotOwnerApplication[];
  meta: PaginationMeta & { pendingCount: number };
}

export async function listSpotOwnerApplications(params?: {
  status?: SpotOwnerApplicationStatus;
  page?: number;
  limit?: number;
}) {
  const { data } = await api.get<SpotOwnerApplicationsResponse>(
    "/admin/spot-owner-applications",
    { params }
  );
  return data;
}

export async function reviewSpotOwnerApplication(
  id: string,
  payload: { action: "approve" | "reject"; rejectReason?: string }
) {
  const { data } = await api.patch<SpotOwnerApplication>(
    `/admin/spot-owner-applications/${id}`,
    payload
  );
  return data;
}

export async function getPendingOwnerCount() {
  const { meta } = await listSpotOwnerApplications({ status: "pending", limit: 1 });
  return meta.pendingCount;
}
