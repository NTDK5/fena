import { api } from "./client";
import type { Spot, PaginationMeta } from "@/types";

export interface SpotListParams {
  page?: number;
  limit?: number;
  category?: string;
  status?: string;
  minRating?: number;
  q?: string;
}

interface SpotListResponse {
  spots: Spot[];
  meta: PaginationMeta;
}

export async function listSpots(params: SpotListParams) {
  // Force the paginated response shape by always sending page + limit.
  const { data } = await api.get<SpotListResponse | Spot[]>("/spot", {
    params: { page: 1, limit: 20, ...params },
  });
  if (Array.isArray(data)) {
    return {
      spots: data,
      meta: {
        total: data.length,
        page: 1,
        limit: data.length,
        totalPages: 1,
      } as PaginationMeta,
    };
  }
  return data;
}

export async function searchSpots(q: string) {
  const { data } = await api.get<{ data: Spot[]; meta: PaginationMeta }>(
    "/spot/search",
    { params: { q } }
  );
  return data;
}

export async function getSpot(id: string) {
  const { data } = await api.get<Spot>(`/spot/${id}`);
  return data;
}

export interface SpotPayload {
  title: string;
  description: string;
  category: string;
  address: string;
  priceRange: string;
  lat?: number;
  lng?: number;
  tags?: string[];
  features?: string[];
  bestTime?: string;
  website?: string;
  instagram?: string;
  facebook?: string;
  twitter?: string;
  phone?: string;
  email?: string;
  images?: string[];
  thumbnail?: string;
}

export async function createSpot(payload: SpotPayload, files?: File[]) {
  if (files && files.length) {
    const form = buildSpotForm(payload, files);
    const { data } = await api.post<Spot>("/spot", form);
    return data;
  }
  const { data } = await api.post<Spot>("/spot", payload);
  return data;
}

export async function updateSpot(
  id: string,
  payload: Partial<SpotPayload>,
  files?: File[]
) {
  if (files && files.length) {
    const form = buildSpotForm(payload, files);
    const { data } = await api.put<Spot>(`/spot/${id}`, form);
    return data;
  }
  const { data } = await api.put<Spot>(`/spot/${id}`, payload);
  return data;
}

export async function updateSpotStatus(
  id: string,
  status: "approved" | "rejected",
  rejectReason?: string
) {
  const { data } = await api.patch<Spot>(`/admin/spots/${id}/status`, {
    status,
    rejectReason,
  });
  return data;
}

export async function deleteSpot(id: string) {
  const { data } = await api.delete(`/spot/${id}`);
  return data;
}

/** Permanently remove a rejected listing (admin moderation). */
export async function deleteRejectedSpot(id: string) {
  const { data } = await api.delete(`/admin/spots/${id}`);
  return data;
}

export async function setEditorsPick(
  id: string,
  isEditorsPick: boolean,
  weeklyRank?: number | null
) {
  const { data } = await api.put<Spot>(`/spot/${id}/editors-pick`, {
    isEditorsPick,
    weeklyRank,
  });
  return data;
}

export async function getEditorsPicks(limit = 10) {
  const { data } = await api.get<Spot[]>("/spot/editors-picks", {
    params: { limit },
  });
  return data;
}

export async function getWeeklyChampion() {
  try {
    const { data } = await api.get<Spot>("/spot/weekly-champion");
    return data;
  } catch {
    return null;
  }
}

export interface WeeklyRankEntry {
  spotId: string;
  score: number;
  topVibes: string[];
  rank: number;
  weekNumber: number;
  spot: Spot;
}

export async function getWeeklySpotRank() {
  const { data } = await api.get<{
    weekNumber: number;
    spots: WeeklyRankEntry[];
  }>("/spot/weeklyspotrank");
  return data;
}

export async function runWeeklyChampionJob() {
  const { data } = await api.post("/spot/cron/weekly-champion");
  return data;
}

function buildSpotForm(
  payload: Partial<SpotPayload>,
  files: File[]
): FormData {
  const form = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach((v) => form.append(key, String(v)));
    } else {
      form.append(key, String(value));
    }
  });
  files.forEach((f) => form.append("images", f));
  return form;
}
