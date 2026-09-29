import { api } from "./client";
import type { Vibe } from "@/types";

export async function listVibes() {
  const { data } = await api.get<Vibe[]>("/vibes");
  return data;
}

export async function createVibe(payload: {
  name: string;
  icon: string;
  color: string;
  themeKey?: string | null;
}) {
  const { data } = await api.post<Vibe>("/vibes", payload);
  return data;
}

export async function updateVibe(
  id: string,
  payload: Partial<{ name: string; icon: string; color: string; themeKey: string | null }>
) {
  const { data } = await api.put<Vibe>(`/vibes/${id}`, payload);
  return data;
}

export async function deleteVibe(id: string) {
  const { data } = await api.delete(`/vibes/${id}`);
  return data;
}
