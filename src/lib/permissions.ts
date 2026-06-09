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

export function displayRole(user: AuthUser | null | undefined): string {
  if (!user) return "";
  return user.roleLabel ?? (user.roleSlug === "superadmin" ? "Superadmin" : user.roleSlug ?? user.role);
}
