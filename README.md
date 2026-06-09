# FENA · ፍና — Admin Console

Production web console for the VibeSpot ("FENA") platform. React 19 + TypeScript +
Vite SPA, pixel-faithful to the "Editorial Operations" design system, wired to the
existing Express/Prisma API.

## Stack

| Layer | Choice |
|-------|--------|
| Framework | React 19 + TypeScript + Vite 6 |
| Routing | React Router 7 |
| Data | TanStack Query v5 |
| Auth | Zustand (persisted) + axios interceptors (JWT access + refresh) |
| Forms | React Hook Form + Zod |
| Charts | Custom SVG (ported from the prototype's `fena.js`) |
| Styling | `src/styles/fena.css` (ported design tokens) + per-feature CSS |

## Prerequisites

The console talks to the backend in `../vibesport_api/backend`. That API must be
running and migrated with the new admin models. From the backend folder:

```bash
# Apply the new schema (PlatformSettings, AuditLog, SpotComment.moderationStatus)
npx prisma db push
npx prisma generate
npm run dev        # or however the API is normally started
```

You also need a user with `role = "superadmin"` to sign in (the console rejects all
other roles). You can register one against `/api/auth/register` with `role: "superadmin"`.

## Develop

```bash
cd fena-admin
cp .env.example .env        # set VITE_API_URL to your API origin (default http://localhost:5000)
npm install
npm run dev                 # http://localhost:5173
```

The backend CORS allowlist already includes `http://localhost:5173` and `:4173`.
Add more origins via the backend `ADMIN_ORIGINS` env (comma-separated).

## Build

```bash
npm run build               # tsc -b && vite build  → dist/
npm run preview             # serve the production build on :4173
```

### Optional: serve from the API

Copy `dist/` into the backend's `public/admin/` and add an SPA fallback route, or
host the static build anywhere and point `VITE_API_URL` at the API.

## Project structure

```
src/
  app/         providers, router, query client, auth store, ProtectedRoute
  api/         typed clients: client (axios), auth, admin, spots, users, vibes
  components/
    shell/     AppShell, Rail, Topbar, PageHead, icons
    charts/    Sparkline, Donut, BarTrend, MultiLine
    ui/        Toast, Modal, loading/empty/error states
  features/
    auth/       LoginPage, Unauthorized
    overview/   Platform Pulse
    analytics/  Advanced Analytics
    curation/   Champion + Editor's Picks + live phone preview
    moderation/ Review queue
    taxonomy/   Vibes & Moods CRUD
    settings/   Platform configuration (scroll-fixed)
    spots/      list / create / edit / detail (NEW)
    users/      list / detail (NEW)
  styles/      fena.css design tokens
  types/       API DTOs aligned with the backend
```

## Screens

Overview · Analytics · Curation · Moderation · Taxonomy · Settings · Login (parity
with the design HTML) plus **Spots** and **Users** built with the same `fena.css`
patterns.

## Notes / deferred

- Role changes from the Users screen need a dedicated backend endpoint (deferred).
- Map picker uses lat/lng inputs (Leaflet/Mapbox can be added later).
- "Purge removed reviews" maintenance action awaits a backend endpoint.
- Create-spot category list is restricted to the categories the backend
  `createSpotSchema` accepts; edit exposes the full enum.
