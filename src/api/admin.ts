import { api } from "./client";
import type {
  Overview,
  EngagementAnalytics,
  CatalogAnalytics,
  SocialAnalytics,
  ChampionAnalytics,
  ReviewQueueResponse,
  ModerationStatus,
  SettingsResponse,
  PlatformConfig,
  Mood,
  Category,
  AuditEntry,
  PaginationMeta,
} from "@/types";

export async function getOverview() {
  const { data } = await api.get<Overview>("/admin/overview");
  return data;
}

export async function getEngagement(params?: { from?: string; to?: string }) {
  const { data } = await api.get<EngagementAnalytics>(
    "/admin/analytics/engagement",
    { params }
  );
  return data;
}

export async function getCatalog(params?: { from?: string; to?: string }) {
  const { data } = await api.get<CatalogAnalytics>("/admin/analytics/catalog", {
    params,
  });
  return data;
}

export async function getSocial(params?: { from?: string; to?: string }) {
  const { data } = await api.get<SocialAnalytics>("/admin/analytics/social", {
    params,
  });
  return data;
}

export async function getChampionAnalytics() {
  const { data } = await api.get<ChampionAnalytics>("/admin/analytics/champion");
  return data;
}

export interface ReviewQueueParams {
  page?: number;
  limit?: number;
  status?: ModerationStatus | "all";
  rating?: number;
  lowrating?: boolean;
  sort?: "newest" | "lowest";
}

export async function getReviews(params: ReviewQueueParams) {
  const { data } = await api.get<ReviewQueueResponse>("/admin/reviews", {
    params,
  });
  return data;
}

export async function moderateReview(
  id: string,
  action: "approve" | "hide" | "remove"
) {
  const { data } = await api.patch(`/admin/reviews/${id}`, { action });
  return data;
}

export async function getSettings() {
  const { data } = await api.get<SettingsResponse>("/admin/settings");
  return data;
}

export async function updateSettings(config: PlatformConfig) {
  const { data } = await api.put<SettingsResponse>("/admin/settings", config);
  return data;
}

export async function getMoods() {
  const { data } = await api.get<Mood[]>("/admin/moods");
  return data;
}

export async function createMood(payload: { name: string; icon?: string }) {
  const { data } = await api.post<Mood>("/admin/moods", payload);
  return data;
}

export async function updateMood(
  id: string,
  payload: { name?: string; icon?: string }
) {
  const { data } = await api.put<Mood>(`/admin/moods/${id}`, payload);
  return data;
}

export async function deleteMood(id: string) {
  const { data } = await api.delete(`/admin/moods/${id}`);
  return data;
}

export async function getCategories() {
  const { data } = await api.get<Category[]>("/admin/categories");
  return data;
}

export async function createCategory(payload: {
  label: string;
  slug?: string;
  icon?: string;
  themeKey?: string;
  sortOrder?: number;
  active?: boolean;
}) {
  const { data } = await api.post<Category>("/admin/categories", payload);
  return data;
}

export async function updateCategory(
  id: string,
  payload: Partial<{
    label: string;
    slug: string;
    icon: string;
    themeKey: string;
    sortOrder: number;
    active: boolean;
  }>
) {
  const { data } = await api.put<Category>(`/admin/categories/${id}`, payload);
  return data;
}

export async function deleteCategory(id: string) {
  const { data } = await api.delete(`/admin/categories/${id}`);
  return data;
}

export async function getAudit(params?: { page?: number; limit?: number }) {
  const { data } = await api.get<{ data: AuditEntry[]; meta: PaginationMeta }>(
    "/admin/audit",
    { params }
  );
  return data;
}
