import type { SpotCategory } from "@/types";

export function formatNumber(n: number | null | undefined): string {
  if (n == null) return "0";
  return n.toLocaleString();
}

export function timeAgo(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString();
}

const CATEGORY_LABELS: Record<string, string> = {
  photo_spot: "Photo spot",
  activity: "Activity",
  gallery: "Gallery",
  workspace: "Workspace",
  restaurant: "Restaurant",
  art: "Art",
  sports: "Sports",
  entertainment: "Entertainment",
  nature: "Nature",
  culture: "Culture",
  nightlife: "Nightlife",
};

export function categoryLabel(c?: string | null): string {
  if (!c) return "—";
  return CATEGORY_LABELS[c] ?? c;
}

/** Map a spot category to the closest design duotone class. */
export function duotoneFor(c?: SpotCategory | string | null): string {
  switch (c) {
    case "restaurant":
    case "workspace":
      return "duo-cafe";
    case "nightlife":
      return "duo-rooftop";
    case "gallery":
    case "art":
    case "culture":
      return "duo-gallery";
    case "nature":
    case "sports":
    case "activity":
      return "duo-park";
    case "photo_spot":
      return "duo-alley";
    case "entertainment":
      return "duo-bar";
    default:
      return "duo-cafe";
  }
}

export function initials(name?: string | null): string {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function avatarColor(seed: string): string {
  const colors = [
    "var(--ember)",
    "var(--moss)",
    "var(--indigo)",
    "var(--gold)",
    "var(--rose)",
  ];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return colors[h % colors.length];
}
