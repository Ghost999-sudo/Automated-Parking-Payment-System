# Automated Parking Frontend

React + TypeScript + Vite frontend for the Automated Parking Management and Payment System.

## Implemented phases

### Phase 1 — foundation

- Vite + React 18 + TypeScript configuration.
- Tailwind CSS styling baseline.
- React Router mounted with root and not-found routes.
- Centralized Axios client for `/api/v1` with envelope unwrapping and normalized errors.
- Environment-based configuration and development proxy.
- ESLint, Prettier, Vitest and React Testing Library setup.

### Phase 2 — design system, layout and navigation

- Shared design tokens for colour, typography, spacing, radius, shadows and z-index.
- Reusable UI primitives for actions, status, layout, forms, tables, feedback and overlays.
- Responsive application shell with sidebar, topbar, breadcrumbs, profile and notification areas.
- Role-aware navigation configuration for `ADMIN`, `ATTENDANT` and `OWNER`.
- Mobile navigation drawer with focus handling and keyboard support.
- Dev-only `/design-system` preview for visual review of the component set.

### Phase 3 — authentication and role-based access

- Login page wired to `POST /api/v1/auth/login`.
- Session restored from `GET /api/v1/auth/me` using the stored JWT.
- Logout calls `POST /api/v1/auth/logout` and clears the local token.
- Protected routes with backend-backed role checks for UX only.
- Automatic redirect to login for unauthenticated or expired sessions.
- Clear feedback for invalid credentials, inactive accounts, rate limiting and forbidden actions.

### Phase 4 — dashboards and parking overview

- Role-specific landing routes: `/dashboard` for `ADMIN` and `ATTENDANT`, `/my-dashboard` for `OWNER`.
- Staff dashboard backed by `/dashboard/summary`, `/reports/revenue`, `/reports/occupancy` and `/reports/payments`.
- Owner dashboard backed by `/wallet`, `/sessions/active`, `/vehicles`, `/payments` and `/wallet/transactions`.
- KPI cards, revenue and occupancy charts, outstanding-payment and recent-activity tables.
- Date and grouping filters sent only to the report endpoints that support them.
- Per-section loading skeletons, empty states, backend error messages and refresh actions.
- Owner-level aggregate statistics are intentionally omitted because the backend exposes no owner summary or cross-vehicle session-history endpoint.

### Phase 5 — vehicle and parking lot management

- Vehicle list with backend registration search, explicit current-page type filtering and role-scoped records.
- Vehicle detail with backend parking history from `/vehicles/{id}/sessions`.
- Staff-only vehicle create/edit forms using the exact `CreateVehicleRequest` and `UpdateVehicleRequest` fields.
- Admin owner picker from `/users` with a manual owner-ID fallback; attendants cannot be given an owner-dropdown endpoint the backend does not permit.
- Parking lot list and detail backed by `/parking-lots`, `/parking-lots/{id}` and `/parking-lots/{id}/occupancy`.
- Admin-only facility create/edit and full-update status changes; activation and deactivation use `PUT`, not an invented status endpoint.
- Facility activity from `/reports/sessions?lotId=...`.
- Duplicate registration, invalid owner, validation-field and backend error messages surfaced in forms.
- No delete actions are shown because the backend exposes no vehicle or facility delete endpoint.

Later feature pages and operational workflows remain deferred. Role checks in the navigation and routes are UX-only; the backend remains authoritative.

## Setup

```bash
npm install
copy .env.example .env
npm run dev
```

The development server runs at `http://localhost:5173`.

## Environment variables

| Variable              | Purpose                                   | Default                 |
| --------------------- | ----------------------------------------- | ----------------------- |
| `VITE_API_BASE_URL`   | Browser-facing API base path              | `/api/v1`               |
| `VITE_BACKEND_TARGET` | Vite dev proxy target for `/api` requests | `http://localhost:8080` |

Keeping `VITE_API_BASE_URL` same-origin avoids cross-origin restrictions on custom headers and pagination response headers. Production deployments should route `/api` to the backend at the reverse-proxy or web-server layer.

## Scripts

| Command                | Purpose                                      |
| ---------------------- | -------------------------------------------- |
| `npm run dev`          | Start the Vite development server            |
| `npm run build`        | Type-check and create the production build   |
| `npm run preview`      | Serve the production build locally           |
| `npm run typecheck`    | Run TypeScript project checks                |
| `npm run lint`         | Run ESLint with warnings treated as failures |
| `npm run format`       | Format files with Prettier                   |
| `npm run format:check` | Verify formatting                            |
| `npm test`             | Run the Vitest suite once                    |
| `npm run test:watch`   | Run Vitest in watch mode                     |

## Backend

The backend must be running separately with its required database and JWT environment variables. This frontend never connects to MariaDB directly.
