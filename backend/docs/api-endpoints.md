# API Endpoints

Base path: `/api/v1`

Swagger UI: `http://localhost:8080/swagger-ui.html`  
OpenAPI JSON: `http://localhost:8080/v3/api-docs`

## Contract from the technical specification

| Area | Endpoints |
|---|---|
| Authentication | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Users | `GET/POST /users`, `GET/PUT /users/{id}`, `PATCH /users/{id}/status` |
| Vehicles | `GET/POST /vehicles`, `GET/PUT /vehicles/{id}`, `GET /vehicles/{id}/sessions` |
| Parking lots | `GET/POST /parking-lots`, `GET/PUT /parking-lots/{id}`, `GET /parking-lots/{id}/occupancy` |
| Pricing | `GET/POST /pricing-rules`, `PUT /pricing-rules/{id}`, `PATCH /pricing-rules/{id}/status` |
| Sessions | `POST /sessions/check-in`, `GET /sessions/active`, `GET /sessions/{id}`, `POST /sessions/{id}/checkout-quote`, `POST /sessions/{id}/complete` |
| Tickets | `POST /tickets/generate`, `POST /tickets/validate`, `GET /tickets/validate/{token}` (deprecated), `POST /tickets/{id}/reissue`, `POST /tickets/{id}/invalidate` |
| Payments | `POST /payments/mpesa`, `POST /payments/wallet`, `POST /payments/cash`, `POST /payments/callback`, `GET /payments`, `GET /payments/{id}` |
| Wallet | `GET /wallet`, `GET /wallet/transactions`, `POST /wallet/deposit` |
| Dashboard | `GET /dashboard/summary` |
| Reports | `GET /reports/revenue`, `GET /reports/sessions`, `GET /reports/payments`, `GET /reports/occupancy` |

## Pagination

List endpoints accept optional `page` (zero-based, default `0`), `size` (default `50`, maximum `200`) and `sort` (`property` or `property,asc|desc`) query parameters. Response bodies remain lists for backward compatibility. Pagination metadata is returned in `X-Total-Count`, `X-Page` and `X-Page-Size` headers. Invalid pagination or sort parameters return `422 VALIDATION_FAILED`.

Paginated endpoints: `GET /users`, `GET /vehicles`, `GET /parking-lots`, `GET /pricing-rules`, `GET /sessions/active`, `GET /vehicles/{id}/sessions`, `GET /payments`, `GET /wallet/transactions`.

## Status-code convention

- `200 OK`: successful read or state-changing action that does not create a new resource.
- `201 CREATED`: a new resource or attempt was persisted (`POST /users`, `/vehicles`, `/parking-lots`, `/pricing-rules`, `/sessions/check-in`, `/tickets/generate`, `/payments/cash`, `/payments/mpesa`).
- `400 BAD_REQUEST`: malformed body or invalid query parameter type.
- `401 UNAUTHORIZED` / `403 FORBIDDEN`: missing credentials / insufficient role.
- `404 NOT_FOUND`: missing resource or owner-scoped resource not visible to the caller.
- `409 CONFLICT`: business-rule conflict such as duplicate active session, invalid state or amount due exceeded.
- `422 UNPROCESSABLE_ENTITY`: bean-validation or pagination/sort validation failure.
- `429 TOO_MANY_REQUESTS`: more than five failed logins for the same email and client IP within fifteen minutes; the counter clears on a successful login.
- `502 BAD_GATEWAY`: payment provider initiation failure.

All errors use the same `{ success: false, message, errorCode, errors, timestamp }` envelope. Swagger documents bearer authentication only on protected operations; login, M-Pesa callback and OpenAPI documents themselves are public.

## Phase 2 availability

Implemented endpoints:

| Method | Endpoint | Access |
|---|---|---|
| `POST` | `/api/v1/auth/login` | Public |
| `POST` | `/api/v1/auth/logout` | Authenticated |
| `GET` | `/api/v1/auth/me` | Authenticated |
| `GET` | `/api/v1/users` | `ADMIN` |
| `POST` | `/api/v1/users` | `ADMIN` |
| `GET` | `/api/v1/users/{id}` | `ADMIN` |
| `PUT` | `/api/v1/users/{id}` | `ADMIN` |
| `PATCH` | `/api/v1/users/{id}/status` | `ADMIN` |

Send the access token as `Authorization: Bearer <token>`.

Login request:

```json
{ "email": "admin@example.com", "password": "strong-password" }
```

Login response data:

```json
{
  "token": "<jwt>",
  "tokenType": "Bearer",
  "expiresInSeconds": 900,
  "user": {
    "userId": 1,
    "fullName": "System Administrator",
    "email": "admin@example.com",
    "phone": null,
    "role": "ADMIN",
    "status": "ACTIVE",
    "createdAt": "2026-11-28T15:30:00+03:00",
    "updatedAt": "2026-11-28T15:30:00+03:00"
  }
}
```

Logout is client-side: the endpoint confirms logout and clears the current server-side security context, but the JWT remains valid until expiry. Deleting or deactivating a user causes immediate rejection because every request resolves the current user from the database.

## Phase 3 availability

| Method | Endpoint | Access |
|---|---|---|
| `GET` | `/api/v1/vehicles` | `ADMIN`, `ATTENDANT`, `OWNER` |
| `POST` | `/api/v1/vehicles` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/vehicles/{id}` | `ADMIN`, `ATTENDANT`, or owning `OWNER` |
| `PUT` | `/api/v1/vehicles/{id}` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/parking-lots` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/parking-lots` | `ADMIN` |
| `GET` | `/api/v1/parking-lots/{id}` | `ADMIN`, `ATTENDANT` |
| `PUT` | `/api/v1/parking-lots/{id}` | `ADMIN` |
| `GET` | `/api/v1/parking-lots/{id}/occupancy` | `ADMIN`, `ATTENDANT` |

Vehicle search uses `GET /vehicles?plateNumber=KDA123A`. Registration numbers are trimmed, upper-cased and have internal whitespace removed before storage and search. An optional `ownerId` can be supplied when registering or updating a vehicle; it must identify an active `OWNER` account. `OWNER` users only see vehicles associated with their account even when they provide another `ownerId`.

Facility occupancy is calculated as:

`availableSpaces = max(0, totalCapacity - count(ACTIVE or AWAITING_PAYMENT sessions))`

## Phase 4 availability

| Method | Endpoint | Access |
|---|---|---|
| `GET` | `/api/v1/pricing-rules` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/pricing-rules` | `ADMIN` |
| `GET` | `/api/v1/pricing-rules/{id}` | `ADMIN`, `ATTENDANT` |
| `PUT` | `/api/v1/pricing-rules/{id}` | `ADMIN` |
| `PATCH` | `/api/v1/pricing-rules/{id}/status` | `ADMIN` |

Effective periods are treated as half-open intervals: `[effectiveFrom, effectiveUntil)`. A null `effectiveUntil` means the rule remains effective indefinitely. Overlapping periods are rejected for the same facility and vehicle category, regardless of status. Adjacent periods where one rule's `effectiveUntil` equals another's `effectiveFrom` are allowed.

Validation rules:

- `hourlyRate > 0` with at most two decimal places
- `gracePeriodMinutes >= 0`
- `billingIncrementMinutes >= 1`
- `effectiveUntil > effectiveFrom` when supplied

Editing or deactivating a pricing rule never changes values already copied into parking sessions.

## Phase 5 availability

| Method | Endpoint | Access |
|---|---|---|
| `POST` | `/api/v1/sessions/check-in` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/sessions/active` | `ADMIN`, `ATTENDANT` (all sessions); `OWNER` (own vehicles only) |
| `GET` | `/api/v1/sessions/{id}` | `ADMIN`, `ATTENDANT`, or owning `OWNER` |
| `GET` | `/api/v1/sessions/{id}/estimate` | owning `OWNER` (read-only) |
| `GET` | `/api/v1/vehicles/{id}/sessions` | `ADMIN`, `ATTENDANT`, or owning `OWNER` |
| `POST` | `/api/v1/sessions/{id}/checkout-quote` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/sessions/{id}/complete` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/tickets/generate` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/tickets/validate` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/tickets/validate/{token}` (deprecated) | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/tickets/{id}/reissue` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/tickets/{id}/invalidate` | `ADMIN`, `ATTENDANT` |

Check-in body: `{ "vehicleId": 1, "lotId": 2 }`. The backend generates the entry timestamp, locks the facility row, verifies capacity and duplicate-active-session rules, selects the active pricing rule matching the facility and vehicle category, snapshots rate/grace/increment, and returns the session plus a QR ticket token and PNG data URI.

The checkout quotation uses the snapshotted values:

`billableMinutes = max(0, totalMinutes - gracePeriod)`

`billableUnits = ceil(billableMinutes / billingIncrementMinutes)`

`quotedFee = billableUnits × (billingIncrementMinutes / 60) × hourlyRateSnapshot`

The fee is rounded to two decimals. A 16-minute stay with a 15-minute increment and a 100 KES hourly rate therefore costs 50 KES (two 15-minute blocks), not 200 KES. `GET /sessions/{id}/estimate` returns the same breakdown for an owning OWNER without changing session status.

A quotation moves the session to `AWAITING_PAYMENT`. Completion requires that status plus verified successful payments covering the quoted fee, then records the exit time. A failed payment can never complete a session.

QR tokens are 32 cryptographically random bytes encoded as URL-safe Base64. Only their SHA-256 hash is stored. The QR payload contains the opaque token only — no personal data or database identifiers. Reissuing a ticket invalidates the previous token immediately. Invalid, reissued and invalidated tokens are rejected with `INVALID_TICKET`. Tokens do not expire by time; they remain valid until reissued or invalidated.

`POST /tickets/validate` accepts the token in the `X-Ticket-Token` header or as `{ "token": "..." }` in the JSON body; the response is identical to validation by path token. The older `GET /tickets/validate/{token}` remains available for compatibility but is deprecated because it places the token in a URL path where proxies and access logs may record it.

## Phase 6 availability

| Method | Endpoint | Access |
|---|---|---|
| `POST` | `/api/v1/payments/mpesa` | `ADMIN`, `ATTENDANT`, or owning `OWNER` |
| `POST` | `/api/v1/payments/wallet` | owning `OWNER` |
| `POST` | `/api/v1/payments/cash` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/payments/callback` | public, shared secret required |
| `GET` | `/api/v1/payments` | `ADMIN`, `ATTENDANT`, `OWNER` (owners are scoped) |
| `GET` | `/api/v1/payments/{id}` | `ADMIN`, `ATTENDANT`, or owning `OWNER` |
| `GET` | `/api/v1/wallet` | `OWNER` (own wallet) |
| `GET` | `/api/v1/wallet/transactions` | `OWNER` (own ledger) |
| `POST` | `/api/v1/wallet/deposit` | `OWNER` |

Payment bodies: `{ "sessionId": 1, "amount": 200.00, "phoneNumber": "254712345678" }` for M-Pesa, `{ "sessionId": 1, "amount": 200.00 }` for wallet/cash (amount omitted means the outstanding balance). An explicit amount must be positive and cannot exceed the remaining amount due. `POST /wallet/deposit` uses `{ "amount": 1000.00, "phoneNumber": "254712345678" }`.

A rejected, timed-out or malformed M-Pesa initiation is persisted as a `FAILED` payment and returns `502 PAYMENT_INITIATION_FAILED`; a successful initiation returns `201` with status `PENDING`. Frontends must treat only the verified callback or explicit `SUCCESS` cash/wallet responses as payment.

`POST /payments/mpesa` accepts an optional `Idempotency-Key` header (letters, digits, `.`, `_` or `-`, at most 100 characters). Repeating the same key with the same session, actor and amount replays the original payment without a second STK push. Reusing it with different values returns `409 PAYMENT_IDEMPOTENCY_CONFLICT`; replaying a failed attempt returns `502 PAYMENT_INITIATION_FAILED`. Keys are stored server-side as attempts, never accepted as proof of payment.

No frontend may declare an M-Pesa payment successful. A payment stays `PENDING` until a callback with the correct shared secret in the `X-Callback-Secret` header, matching checkout reference and matching amount reports success. Query-string secrets are not accepted. Duplicate provider events are acknowledged without a second state change. Failed or mismatched callbacks mark the attempt `FAILED`. Wallet deposits are credited only from a verified callback, using the provider event ID as the unique ledger reference.

`GET /payments` supports optional `sessionId` and `status` filters. A provider receipt from a verified callback is persisted in `payments.provider_receipt` and returned as `receiptNumber`. Cash, wallet and not-yet-confirmed M-Pesa attempts fall back to `RCP-<paymentId>`, which is an internal identifier and not proof of provider settlement.

## Current limitations

- Refunds, cancellations and payment reversals are not exposed through the API. Failed and reversed records are preserved, but the `REVERSED` status is not produced by any current operation.
- The `system_settings` table is retained for future use; no API reads or modifies it.
- CSV/PDF export is not implemented; the JSON report endpoints are the supported contract.
- Ticket tokens have no time-based expiry.

## Phase 7 availability

| Method | Endpoint | Access |
|---|---|---|
| `GET` | `/api/v1/dashboard/summary` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/reports/revenue` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/reports/sessions` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/reports/payments` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/reports/occupancy` | `ADMIN`, `ATTENDANT` |

`GET /dashboard/summary` returns registered vehicle count, total capacity and occupancy of active facilities, active and completed session counts, daily/weekly/monthly revenue, revenue by payment method, the ten most recent payments and the ten most recent parking sessions.

`GET /reports/revenue` accepts `from`, `to` (ISO-8601 instants), `groupBy` (`DAY`, `WEEK` or `MONTH`, default `DAY`), `lotId` and `paymentMethod`. Invalid `groupBy` values return `400 VALIDATION_FAILED` instead of silently defaulting to `DAY`. Buckets are keyed in the display time zone (`Africa/Nairobi`) using local dates, ISO weeks (`YYYY-Www`) or months (`YYYY-MM`). Revenue always comes from `SUCCESS` payments only.

`GET /reports/sessions` accepts `from`, `to`, `lotId`, `status`, `vehicleId` and `vehicleType`. `GET /reports/payments` accepts `from`, `to`, `lotId`, `method` and `status`, and also returns sessions in `AWAITING_PAYMENT` with a positive remaining balance. `GET /reports/occupancy` accepts `from`, `to` and `lotId` and returns current occupancy plus session counts per facility.

`/v3/api-docs` and Swagger UI are disabled by default; set `SPRINGDOC_ENABLED=true` for local development. Bearer security is documented only on protected operations; login and the M-Pesa callback are public. CORS preflight from `http://localhost:5173` is allowed.

## Response format

Success:

```json
{
  "success": true,
  "message": "Vehicle registered successfully",
  "data": { "vehicleId": 1, "plateNumber": "KDA123A" },
  "timestamp": "2026-11-28T07:30:00Z"
}
```

Error:

```json
{
  "success": false,
  "message": "Request validation failed",
  "errorCode": "VALIDATION_FAILED",
  "errors": { "plateNumber": "must not be blank" },
  "timestamp": "2026-11-28T07:30:00Z"
}
```

The `errors` field is omitted when there are no field-level errors. Raw exceptions, SQL details and stack traces are never returned.
