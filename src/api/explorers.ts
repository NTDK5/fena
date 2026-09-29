import { api } from "./client";

export interface ExplorerSummary {
  id: string;
  name: string;
  username?: string | null;
  profileImage?: string | null;
  homeCity?: string | null;
  spotCount?: number;
  followerCount?: number;
}

export async function listExplorers(q?: string) {
  const { data } = await api.get<{ explorers: ExplorerSummary[] }>("/explorers", {
    params: { q: q || undefined, limit: 40 },
  });
  return data.explorers ?? [];
}
