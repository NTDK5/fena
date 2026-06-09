import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "./authStore";
import { Unauthorized } from "@/features/auth/Unauthorized";
import { canAccessConsole } from "@/lib/permissions";

export function ProtectedRoute() {
  const { accessToken, user } = useAuthStore();

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }
  if (user && !canAccessConsole(user)) {
    return <Unauthorized />;
  }
  return <Outlet />;
}
