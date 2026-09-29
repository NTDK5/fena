import { Navigate } from "react-router-dom";
import { useAuthStore } from "./authStore";
import { hasAnyPermission, hasPermission } from "@/lib/permissions";

/** Blocks a console page when the signed-in role lacks the permission, even via a direct URL. */
export function PermissionRoute({
  permission,
  any,
  children,
}: {
  permission?: string;
  any?: string[];
  children: React.ReactNode;
}) {
  const user = useAuthStore((s) => s.user);
  const ok = permission
    ? hasPermission(user, permission)
    : any
      ? hasAnyPermission(user, any)
      : false;
  if (!ok) return <Navigate to="/overview" replace />;
  return <>{children}</>;
}
