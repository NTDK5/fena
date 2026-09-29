import { createBrowserRouter, Navigate } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { PermissionRoute } from "./PermissionRoute";
import { AppShell } from "@/components/shell/AppShell";
import { LoginPage } from "@/features/auth/LoginPage";
import { OverviewPage } from "@/features/overview/OverviewPage";
import { AnalyticsPage } from "@/features/analytics/AnalyticsPage";
import { CurationPage } from "@/features/curation/CurationPage";
import { ModerationPage } from "@/features/moderation/ModerationPage";
import { TaxonomyPage } from "@/features/taxonomy/TaxonomyPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { SpotsListPage } from "@/features/spots/SpotsListPage";
import { SpotEditorPage } from "@/features/spots/SpotEditorPage";
import { SpotDetailPage } from "@/features/spots/SpotDetailPage";
import { UsersListPage } from "@/features/users/UsersListPage";
import { UserDetailPage } from "@/features/users/UserDetailPage";
import { RolesListPage } from "@/features/roles/RolesListPage";
import { RoleEditorPage } from "@/features/roles/RoleEditorPage";
import { SpotOwnersPage } from "@/features/spot-owners/SpotOwnersPage";
import { ExplorerApplicationsPage } from "@/features/explorers/ExplorerApplicationsPage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: "/", element: <Navigate to="/overview" replace /> },
          { path: "/overview", element: <PermissionRoute permission="console.access"><OverviewPage /></PermissionRoute> },
          { path: "/analytics", element: <PermissionRoute permission="analytics.read"><AnalyticsPage /></PermissionRoute> },
          { path: "/curation", element: <PermissionRoute permission="curation.manage"><CurationPage /></PermissionRoute> },
          { path: "/moderation", element: <PermissionRoute permission="moderation.review"><ModerationPage /></PermissionRoute> },
          { path: "/taxonomy", element: <PermissionRoute any={["taxonomy.read", "taxonomy.manage"]}><TaxonomyPage /></PermissionRoute> },
          { path: "/settings", element: <PermissionRoute any={["settings.read", "settings.write"]}><SettingsPage /></PermissionRoute> },
          { path: "/spots", element: <PermissionRoute any={["spots.read", "spots.write"]}><SpotsListPage /></PermissionRoute> },
          { path: "/spots/new", element: <PermissionRoute permission="spots.write"><SpotEditorPage /></PermissionRoute> },
          { path: "/spots/:id", element: <PermissionRoute any={["spots.read", "spots.write"]}><SpotDetailPage /></PermissionRoute> },
          { path: "/spots/:id/edit", element: <PermissionRoute permission="spots.write"><SpotEditorPage /></PermissionRoute> },
          { path: "/users", element: <PermissionRoute permission="users.read"><UsersListPage /></PermissionRoute> },
          { path: "/users/:id", element: <PermissionRoute permission="users.read"><UserDetailPage /></PermissionRoute> },
          { path: "/roles", element: <PermissionRoute permission="roles.manage"><RolesListPage /></PermissionRoute> },
          { path: "/roles/new", element: <PermissionRoute permission="roles.manage"><RoleEditorPage /></PermissionRoute> },
          { path: "/roles/:id", element: <PermissionRoute permission="roles.manage"><RoleEditorPage /></PermissionRoute> },
          { path: "/spot-owners", element: <PermissionRoute permission="spot_owners.approve"><SpotOwnersPage /></PermissionRoute> },
          { path: "/explorers", element: <PermissionRoute permission="explorers.approve"><ExplorerApplicationsPage /></PermissionRoute> },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/overview" replace /> },
]);
