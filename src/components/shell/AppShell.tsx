import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import type { ReactNode } from "react";
import { Rail } from "./Rail";
import { useAuthStore } from "@/app/authStore";
import { getMe } from "@/api/auth";

/** Refresh permissions from /user/me on reload (tokens don't embed RBAC). */
function useSessionHydration() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    if (!accessToken) return;
    getMe()
      .then((me) =>
        setUser({
          id: me.id,
          email: me.email,
          name: me.name,
          role: me.role,
          roleSlug: me.roleSlug,
          roleId: me.roleId,
          roleLabel: me.roleLabel,
          permissions: me.permissions ?? [],
        })
      )
      .catch(() => {
        /* 401 handled by api client interceptor */
      });
  }, [accessToken, setUser]);
}

export function AppShell() {
  useSessionHydration();

  return (
    <div className="app">
      <Rail />
      <div className="main">
        <Outlet />
      </div>
    </div>
  );
}

/** Single scrollable region for a page (the layout/scroll fix). */
export function MainScroll({ children, ref }: { children: ReactNode; ref?: React.Ref<HTMLDivElement> }) {
  return (
    <div className="main-scroll" ref={ref}>
      <div className="content">{children}</div>
    </div>
  );
}
