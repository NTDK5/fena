import { NavLink, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { NavIcon, type IconName } from "./icons";
import { useAuthStore } from "@/app/authStore";
import { logout } from "@/api/client";
import { getReviews } from "@/api/admin";
import { getPendingOwnerCount } from "@/api/spotOwners";
import { getPendingExplorerCount } from "@/api/explorersAdmin";
import { initials } from "@/lib/format";
import { displayRole, hasPermission } from "@/lib/permissions";

interface NavItem {
  group?: string;
  id?: string;
  label?: string;
  to?: string;
  icon?: IconName;
  permission?: string;
  permissionAny?: string[];
}

const NAV: NavItem[] = [
  { group: "Operate" },
  { id: "overview", label: "Platform Pulse", to: "/overview", icon: "pulse", permission: "console.access" },
  { id: "analytics", label: "Analytics", to: "/analytics", icon: "chart", permission: "analytics.read" },
  { group: "Catalog" },
  { id: "spots", label: "Spots", to: "/spots", icon: "pin", permissionAny: ["spots.read", "spots.write"] },
  { id: "curation", label: "Curation", to: "/curation", icon: "star", permission: "curation.manage" },
  { id: "moderation", label: "Moderation", to: "/moderation", icon: "shield", permission: "moderation.review" },
  { id: "taxonomy", label: "Vibes & Moods", to: "/taxonomy", icon: "tag", permissionAny: ["taxonomy.manage", "taxonomy.read"] },
  { group: "People" },
  { id: "users", label: "Users", to: "/users", icon: "users", permission: "users.read" },
  { id: "roles", label: "Roles", to: "/roles", icon: "key", permission: "roles.manage" },
  { id: "spot-owners", label: "Spot Owners", to: "/spot-owners", icon: "store", permission: "spot_owners.approve" },
  { id: "explorers", label: "Explorers", to: "/explorers", icon: "compass", permission: "explorers.approve" },
  { group: "Platform" },
  { id: "settings", label: "Settings", to: "/settings", icon: "gear", permissionAny: ["settings.read", "settings.write"] },
];

function navVisible(item: NavItem, user: ReturnType<typeof useAuthStore.getState>["user"]) {
  if (item.permission) return hasPermission(user, item.permission);
  if (item.permissionAny) return item.permissionAny.some((p) => hasPermission(user, p));
  return true;
}

export function Rail({ open }: { open?: boolean }) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  async function handleSignOut() {
    await logout(() => navigate("/login", { replace: true }));
  }

  const { data: pendingOwners } = useQuery({
    queryKey: ["spot-owner-pending-count"],
    queryFn: getPendingOwnerCount,
    refetchInterval: 60_000,
    enabled: hasPermission(user, "spot_owners.approve"),
  });

  const { data: pendingExplorers } = useQuery({
    queryKey: ["explorer-pending-count"],
    queryFn: getPendingExplorerCount,
    refetchInterval: 60_000,
    enabled: hasPermission(user, "explorers.approve"),
  });

  const { data: openCount } = useQuery({
    queryKey: ["moderation-count"],
    queryFn: () => getReviews({ status: "pending", limit: 1 }),
    select: (r) => r.meta.counts.pending,
    refetchInterval: 60_000,
    enabled: hasPermission(user, "moderation.review"),
  });

  return (
    <aside className={`rail${open ? " open" : ""}`}>
      <NavLink to="/overview" className="rail-brand">
        <div className="rail-mark">ፍ</div>
        <div className="rail-word">
          <b>FENA</b>
          <span>Admin Console</span>
        </div>
      </NavLink>
      <nav className="rail-nav">
        {NAV.map((item, i) => {
          if (item.group) {
            const nextItems = NAV.slice(i + 1);
            const groupEnd = nextItems.findIndex((n) => n.group);
            const slice = groupEnd === -1 ? nextItems : nextItems.slice(0, groupEnd);
            const hasVisible = slice.some((n) => !n.group && navVisible(n, user));
            if (!hasVisible) return null;
            return (
              <div className="rail-group" key={`g-${i}`}>
                {item.group}
              </div>
            );
          }
          if (!navVisible(item, user)) return null;
          return (
            <NavLink
              key={item.id}
              to={item.to!}
              className={({ isActive }) => `rail-link${isActive ? " active" : ""}`}
            >
              <NavIcon name={item.icon!} />
              <span>{item.label}</span>
              {item.id === "moderation" && openCount ? (
                <span className="badge">{openCount}</span>
              ) : null}
              {item.id === "spot-owners" && pendingOwners ? (
                <span className="badge">{pendingOwners}</span>
              ) : null}
              {item.id === "explorers" && pendingExplorers ? (
                <span className="badge">{pendingExplorers}</span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>
      <div className="rail-foot">
        <div className="rail-user">
          <div className="rail-ava">{initials(user?.name)}</div>
          <div style={{ minWidth: 0 }}>
            <b>{user?.name ?? "Operator"}</b>
            <span>{displayRole(user)}</span>
          </div>
        </div>
        <button
          type="button"
          className="btn sm rail-signout"
          onClick={() => void handleSignOut()}
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
