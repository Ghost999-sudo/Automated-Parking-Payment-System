# Automated Parking Frontend

React + TypeScript + Vite frontend for the Automated Parking Management and Payment System.

## Login visual asset

The split-screen sign-in page uses `src/assets/parking-facility.jpg`, a locally stored 1600 × 2400 copy of Pexels photo 34746480, “Modern Concrete Parking Structure Under Clear Sky”, by Stephen Leonardi. Source: https://www.pexels.com/photo/modern-concrete-parking-structure-under-clear-sky-34746480/. Downloaded from `https://images.pexels.com/photos/34746480/pexels-photo-34746480.jpeg?auto=compress&cs=tinysrgb&w=1600` on 2026-11-30; SHA-256 `0E26CA4065AB9385510CE57A9052F50485C1159FF1B5B5DAA1DF365B09561BF9`. The photograph is used under the Pexels License (https://www.pexels.com/license/), which permits commercial website/app use and modification and does not require attribution; the source and creator are recorded here for provenance. The source description identifies a minimalistic modern parking garage with strong architectural lines, and OCR of the downloaded copy found no readable text, phone numbers or brand names. No remote image request is made at runtime.

Pexels photo 14002092 by Luis Quintero (SHA-256 `4B3D15A60C9985D9703286D7BEC1E9C10C367B78502A67D878253203F7C21221`) was retired after visual review judged the underground scene to be the wrong subject with a poor login crop. Pexels photo 31595980 by Abdalkafi Alkurdi (SHA-256 `D679DFDB8BBC0DD6FC36EA5A3CAE0E3397AFE6B73E4E4631A98961E9451AC0E5`) was retired after review found a small poster with visible phone numbers in the image; OCR had not detected it, so visual review is required in addition to text scanning. Pexels photo 9702346 by Matheus Bertelli (SHA-256 `DF4E2550A0FEFFA1CF0E493C4B2ED4B32FF14F6B7CEC0FF9B37D137AC46BCDFC`) was retired earlier because visible third-party branding was reported. Pexels permits the copyright use but does not clear depicted trademarks, signage or implied endorsement (https://www.pexels.com/terms-of-service/), so a cleaner, text-free and unmistakably parking-focused photograph was selected instead.

Login screenshots captured from the running dev server with headless Chrome:

- `screenshots/login-desktop.png` — 1440 × 900
- `screenshots/login-tablet.png` — 834 × 1112
- `screenshots/login-mobile.png` — 390 × 844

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

- Redesigned split-screen login page wired to `POST /api/v1/auth/login`, with locally stored parking-facility photography, a scoped forest-green accent, password visibility toggle, and validation that appears only after interaction.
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

- Staff-only `/operations` page with backend vehicle search and selection, active-facility selection, persisted vehicle-type confirmation, and current occupancy with manual refresh and retry.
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

### Phase 10 — integration QA and refinement

Automated coverage is organized around the implemented backend-supported workflows and their exact contracts:

| Workflow                            | Automated evidence                                                                                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ADMIN / ATTENDANT / OWNER login     | `authService.test.ts`, `LoginPage.test.tsx`, `AuthProvider.test.tsx`, `App.test.tsx` role-landing and route-guard tests                                                        |
| Vehicle registration and history    | `vehicleService.test.ts`, `vehicles/utils/validation.test.ts`, `App.test.tsx` register-form and role-scoped list tests                                                         |
| Parking lot creation and management | `parkingLotService.test.ts`, `parking-lots/utils/validation.test.ts`, `App.test.tsx` create/edit/occupancy and role-guard tests                                                |
| Pricing display                     | `checkoutService.test.ts` verifies the read-only estimate and mutating quote routes; fee fields come from the backend quote, not frontend pricing rules                        |
| Vehicle check-in                    | `sessionService.test.ts`, `sessions/utils/validation.test.ts` and `App.test.tsx` operations-route guard                                                                        |
| QR ticket generation and validation | `ticketService.test.ts`, `tickets/utils/ticketToken.test.ts` and the staff-only `/tickets` route test                                                                          |
| Cash, wallet and M-Pesa payments    | `paymentService.test.ts` verifies exact bodies, the idempotency header and supported filters; `paymentStatus.test.ts` keeps pending payments pending and stops polling         |
| Session completion                  | `checkoutService.test.ts` verifies `POST /sessions/{id}/complete` and `App.test.tsx` guards the checkout route                                                                 |
| Dashboard updates                   | `dashboardService.test.ts`, `useStaffDashboard.test.tsx`, `DashboardSection.test.tsx` cover backend routes, filters, loading, empty and error states                           |
| Payment history                     | `paymentService.test.ts`, `walletService.test.ts`, `App.test.tsx` verify role-scoped history, detail routes and owner wallet access                                            |
| Reports and user management         | `dashboardService.test.ts`, `userService.test.ts`, `users/utils/validation.test.ts` and `App.test.tsx` verify report filters, admin-only routes and status-change confirmation |
| Unauthorized access attempts        | `ProtectedRoute.test.tsx`, `api/client.test.ts` and `App.test.tsx` verify role redirects plus 401/403 handling without logging token data                                      |

UI/QA refinements in this phase:

- Removed the stale `Pricing — Phase 5` placeholder and the disabled sidebar state; every rendered navigation item is a real route.
- The design-system preview is included only in development builds and development navigation.
- Added a regression test that rejects placeholder links, `href="#"`, phase badges and disabled navigation items.
- Stabilized Vitest execution with explicit worker limits and timeout settings after intermittent fork-worker timeouts.
- Removed the static notifications bell because the backend exposes no notification feed.
- Checkout now surfaces estimate, outstanding-balance and payment-attempt errors with explicit retry actions; payment attempts show a loading state.
- Raised placeholder text contrast and stopped an invalid payment session-ID filter from fetching unfiltered records.
- Corrected owner wallet wording so it describes backend-recorded transactions instead of promising refunds.
- User status changes now require an accessible confirmation step before calling the backend.
- Added route-level code splitting so heavy feature pages, including the Recharts-backed staff dashboard, are loaded on demand.
- Verified modal Escape handling and focus restoration, disabled-button loading behavior, responsive table overflow, captions, empty states and explicit loading/error UI.
- Extended the approved login identity app-wide through shared forest/emerald tokens, exact product copy in the authenticated shell, role-aware navigation groups and a forest-green chart palette.
- Reworked the staff, attendant and owner dashboards plus every supported module to share consistent headers, cards, badges, tables, metric rows, and loading/empty/error/retry states.
- Replaced the reported branded login photograph with a documented, parking-focused facility asset and corrected its alt text.
- Added global reduced-motion support, keyboard-navigable profile menus, breadcrumbs for detail routes, and regression tests for shell navigation, menus, breadcrumbs and modal focus.
- Reworded refresh-only data as “current” or “on refresh”, added per-facility occupancy retry, and removed duplicate status/error presentation.
- Confirmed no credentials or tokens are stored in source or logged; `.env.example` contains only the same-origin API path and development proxy target.

Pricing-rule management, CSV/PDF export, audit logs, system settings, deposit polling, refunds and password storage remain intentionally absent because they are outside the implemented backend workflow or unsupported by its API. An authenticated live browser smoke test still requires the backend database and JWT runtime; it was not simulated with fake data.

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

Final UI/UX verification:

- `npm run typecheck`, `npm run lint` and `npm run format:check` pass against the final files.
- `npm test -- --reporter=dot` passes: 35 test files, 173 tests. Coverage includes the login flow, shell navigation, profile-menu keyboard behaviour, breadcrumbs, modal focus restoration, and all existing feature suites.
- `npm run build` passes without the chunk-size warning. Initial JavaScript is 329.07 kB / 107.26 kB gzip; the lazy login chunk is 118.38 kB / 36.57 kB gzip, its scoped CSS is 5.15 kB / 1.66 kB gzip, and the local parking photograph is emitted as a 483.39 kB asset. The Recharts-backed staff dashboard remains a 416.10 kB / 118.67 kB gzip on-demand chunk.
- Browser QA on `/login` found no console errors, confirmed the local 1600 × 2400 image loaded with the updated alt text, found no horizontal overflow, and regenerated the desktop, tablet and mobile screenshots listed above at their exact viewport sizes. The sign-in card was measured inside each viewport and visually confirmed unclipped.
- `git diff --check` passes (line-ending warnings only) and `git status --short -- backend` is empty.

An authenticated live browser smoke test still requires the backend database and JWT runtime to be configured in this environment; no mock login or fake data was used.
