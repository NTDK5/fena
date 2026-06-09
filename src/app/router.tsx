import { createBrowserRouter, Navigate } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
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

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: "/", element: <Navigate to="/overview" replace /> },
          { path: "/overview", element: <OverviewPage /> },
          { path: "/analytics", element: <AnalyticsPage /> },
          { path: "/curation", element: <CurationPage /> },
          { path: "/moderation", element: <ModerationPage /> },
          { path: "/taxonomy", element: <TaxonomyPage /> },
          { path: "/settings", element: <SettingsPage /> },
          { path: "/spots", element: <SpotsListPage /> },
          { path: "/spots/new", element: <SpotEditorPage /> },
          { path: "/spots/:id", element: <SpotDetailPage /> },
          { path: "/spots/:id/edit", element: <SpotEditorPage /> },
          { path: "/users", element: <UsersListPage /> },
          { path: "/users/:id", element: <UserDetailPage /> },
          { path: "/roles", element: <RolesListPage /> },
          { path: "/roles/new", element: <RoleEditorPage /> },
          { path: "/roles/:id", element: <RoleEditorPage /> },
          { path: "/spot-owners", element: <SpotOwnersPage /> },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/overview" replace /> },
]);
