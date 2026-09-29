import type { AuthUser } from "@/types";

/** Superadmin or explicit permission key. */
export function hasPermission(user: AuthUser | null | undefined, key: string): boolean {
  if (!user) return false;
  if (user.role === "superadmin" || user.roleSlug === "superadmin") return true;
  return user.permissions?.includes(key) ?? false;
}

export function hasAnyPermission(user: AuthUser | null | undefined, keys: string[]): boolean {
  return keys.some((k) => hasPermission(user, k));
}

export function canAccessConsole(user: AuthUser | null | undefined): boolean {
  return hasPermission(user, "console.access");
}

export function isSuperadmin(user: AuthUser | null | undefined): boolean {
  return user?.role === "superadmin" || user?.roleSlug === "superadmin";
}

export const FENA_EXPLORER_SLUG = "fena_explorer";

export function isFenaExplorer(user: AuthUser | null | undefined): boolean {
  return user?.roleSlug === FENA_EXPLORER_SLUG;
}

/** Staff with spots.write may edit any listing. Explorers only edit listings they created or are credited on. */
export function canEditSpotRecord(
  user: AuthUser | null | undefined,
  spot: { createdBy?: string; discoveredBy?: string | null },
): boolean {
  if (!hasPermission(user, "spots.write")) return false;
  if (!isFenaExplorer(user)) return true;
  return spot.createdBy === user?.id || spot.discoveredBy === user?.id;
}

export function displayRole(user: AuthUser | null | undefined): string {
  if (!user) return "";
  return user.roleLabel ?? (user.roleSlug === "superadmin" ? "Superadmin" : user.roleSlug ?? user.role);
}
