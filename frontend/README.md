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

### Phase 6 — parking operations, check-in and QR tickets

- Staff-only `/operations` page with backend vehicle search and selection, active-facility selection, persisted vehicle-type confirmation and live occupancy display.
- Check-in uses only the backend `CheckInRequest` fields (`vehicleId`, `lotId`); the backend creates the session, applies pricing and returns the QR ticket.
- Backend error codes for duplicate sessions, full or inactive facilities, missing pricing and missing records are mapped to clear operator guidance.
- Active session table backed by `/sessions/active` with backend pagination and refresh after successful check-in.
- QR ticket display uses the backend-provided `qrCodeDataUri`; no token or QR code is generated locally. Ticket tokens are masked until explicitly revealed.
- Print-friendly ticket layout using the browser print action; there is no invented PDF, download or ticket print endpoint.
- Staff-only `/tickets` page uses `POST /tickets/generate` and `POST /tickets/validate` with the exact backend JSON bodies; tokens are never placed in URL paths.
- New-vehicle registration from operations returns to the selected check-in flow using backend-created vehicle data.
- Only backend fields are shown: no ticket status, human-readable ticket reference or QR expiry is invented where the backend does not expose one.

### Phase 7 — checkout, fee estimation and payment processing

- Staff-only `/checkout` flow: validate a backend QR ticket or enter a session ID, then load the session through `GET /sessions/{id}`.
- Read-only quote preview from `GET /sessions/{id}/estimate`; the actual checkout uses the mutating staff `POST /sessions/{id}/checkout-quote`, which writes the fee and moves the session to `AWAITING_PAYMENT`.
- Fee breakdown uses the backend `CheckoutQuoteResponse` fields only: quoted time, entry time, duration, grace period, billable duration/units, increment, hourly rate, quoted fee and currency.
- Outstanding, quoted and paid amounts come from the staff `GET /reports/payments` outstanding record, not from frontend calculation.
- Staff payment methods are limited to the backend-supported `CASH` and `MPESA` flows; `WALLET` is owner-only and is not offered in staff checkout.
- Cash is recorded through `POST /payments/cash` and shown only after the backend returns `SUCCESS`.
- M-Pesa uses `POST /payments/mpesa` with a short `Idempotency-Key`; initiation is shown as `PENDING` and never as successful.
- M-Pesa status polling uses `GET /payments/{id}` only while the backend status is non-terminal, and stops on `SUCCESS`, `FAILED` or `REVERSED`.
- Failed M-Pesa attempts receive a new idempotency key on retry; the browser never calls the backend callback endpoint or handles its secret.
- Session completion uses staff-only `POST /sessions/{id}/complete`, with the backend enforcing successful payment coverage.
- Backend error codes for invalid tickets/status, missing payment, amount conflicts, idempotency conflicts and provider failures are mapped to clear operator guidance.
- Owner-only wallet payment, payment history pages and wallet navigation are implemented in Phase 8; no refund, reversal or session-cancel action is invented.

### Phase 8 — wallet and payment history

- Owner-only `/wallet` page reads the backend wallet with `GET /wallet` and ledger with `GET /wallet/transactions`; balance changes are shown only after a backend refresh confirms them.
- Deposit initiation posts the exact `DepositRequest` to `POST /wallet/deposit`. The provider response code is labeled as an initiation acknowledgement, not a deposit status.
- There is no deposit-status endpoint, deposit polling route or checkout-request-to-ledger correlation field in the backend, so the page offers an explicit backend refresh after the user completes the STK prompt.
- Owner wallet payment uses `POST /payments/wallet` only for the owner's sessions already placed in `AWAITING_PAYMENT` by staff; failed and already-paid attempts show backend error guidance.
- Refunds are displayed defensively only if a backend transaction row contains `REFUND`; no refund, reversal or cancellation action is invented.
- Role-scoped `/payments` history uses only the backend-supported `sessionId`, `status`, `page`, `size` and `sort` filters. Reference search, method/date filters and owner access to staff reports are not presented.
- `/payments/:id` displays the real backend `PaymentResponse`, with pending statuses remaining pending and polling stopping at terminal backend states.
- Staff-only method/date/lot/status filtering uses the existing `GET /reports/payments` endpoint and clearly labels its totals, payment rows and outstanding sessions.
- Attendants have the same backend payment read/report access as admins; owners see only payments scoped to their vehicles. Staff cannot access wallet routes or wallet deposits.

### Phase 9 — reports and user management

- Staff-only `/reports` page uses real backend report endpoints: `/reports/revenue`, `/reports/sessions`, `/reports/payments`, `/reports/occupancy`.
- Revenue report supports only backend filters `from`, `to`, `groupBy`, `lotId`, `paymentMethod`; session report supports `from`, `to`, `lotId`, `status`, `vehicleId`, `vehicleType`; payment report supports `from`, `to`, `lotId`, `method`, `status`; occupancy supports `from`, `to`, `lotId`.
- Report dates are converted to ISO instants; report tables clearly label totals, buckets, payment attempts, outstanding sessions and occupancy rows from backend responses.
- CSV/PDF export, audit-log viewing and system settings management are not presented as working features because the backend does not expose them.
- Admin-only `/users` management uses real backend endpoints: `GET/POST /users`, `GET/PUT /users/{id}`, `PATCH /users/{id}/status`.
- User forms follow backend contracts: create includes `password` and `role`; update uses full `UpdateUserRequest` fields; status changes use the dedicated status endpoint only.
- Admin can activate/deactivate accounts through backend status endpoint; self-deactivation is blocked in the UI as a safety guard. No audit-log or system-settings screens are invented.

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

## Verification

Phase 6, Phase 7, Phase 8 and Phase 9 frontend verification:

- `npm run typecheck`, `npm run lint` and `npm run format:check` pass.
- `npm test -- --reporter=verbose` passes: 30 test files, 145 tests.
- `npm run build` passes. The existing Vite chunk-size warning remains (main JavaScript chunk 976.93 kB / 289.94 kB gzip).
- `npm audit --audit-level=moderate` reports 0 vulnerabilities.
- `git diff --check` passes (line-ending warnings only) and `git status --short -- backend` is empty.

An authenticated live browser smoke test still requires the backend database and JWT runtime to be configured in this environment.
