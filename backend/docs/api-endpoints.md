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
| Tickets | `POST /tickets/generate`, `GET /tickets/validate/{token}`, `POST /tickets/{id}/reissue`, `POST /tickets/{id}/invalidate` |
| Payments | `POST /payments/mpesa`, `POST /payments/wallet`, `POST /payments/cash`, `POST /payments/callback`, `GET /payments`, `GET /payments/{id}` |
| Wallet | `GET /wallet`, `GET /wallet/transactions`, `POST /wallet/deposit` |
| Dashboard | `GET /dashboard/summary` |
| Reports | `GET /reports/revenue`, `GET /reports/sessions`, `GET /reports/payments`, `GET /reports/occupancy` |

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
| `GET` | `/api/v1/sessions/active` | `ADMIN`, `ATTENDANT`, `OWNER` |
| `GET` | `/api/v1/sessions/{id}` | `ADMIN`, `ATTENDANT`, or owning `OWNER` |
| `GET` | `/api/v1/vehicles/{id}/sessions` | `ADMIN`, `ATTENDANT`, or owning `OWNER` |
| `POST` | `/api/v1/sessions/{id}/checkout-quote` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/sessions/{id}/complete` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/tickets/generate` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/tickets/validate/{token}` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/tickets/{id}/reissue` | `ADMIN`, `ATTENDANT` |
| `POST` | `/api/v1/tickets/{id}/invalidate` | `ADMIN`, `ATTENDANT` |

Check-in body: `{ "vehicleId": 1, "lotId": 2 }`. The backend generates the entry timestamp, locks the facility row, verifies capacity and duplicate-active-session rules, selects the active pricing rule matching the facility and vehicle category, snapshots rate/grace/increment, and returns the session plus a QR ticket token and PNG data URI.

The checkout quotation uses the snapshotted values:

`billableMinutes = max(0, totalMinutes - gracePeriod)`

`billableUnits = ceil(billableMinutes / billingIncrementMinutes)`

`quotedFee = billableUnits × hourlyRateSnapshot`

A quotation moves the session to `AWAITING_PAYMENT`. Completion requires that status plus verified successful payments covering the quoted fee, then records the exit time. A failed payment can never complete a session.

QR tokens are 32 cryptographically random bytes encoded as URL-safe Base64. Only their SHA-256 hash is stored. The QR payload contains the opaque token only — no personal data or database identifiers. Reissuing a ticket invalidates the previous token immediately. Invalid, expired, reissued and invalidated tokens are rejected with `INVALID_TICKET`.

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

Payment bodies: `{ "sessionId": 1, "amount": 200.00, "phoneNumber": "254712345678" }` for M-Pesa, `{ "sessionId": 1, "amount": 200.00 }` for wallet/cash (amount omitted means the outstanding balance). `POST /wallet/deposit` uses `{ "amount": 1000.00, "phoneNumber": "254712345678" }`.

No frontend may declare an M-Pesa payment successful. A payment stays `PENDING` until a callback with the correct shared secret (`X-Callback-Secret` header or `secret` query parameter), matching checkout reference and matching amount reports success. Duplicate provider events are acknowledged without a second state change. Failed or mismatched callbacks mark the attempt `FAILED`. Wallet deposits are credited only from a verified callback, using the provider event ID as the unique ledger reference.

`GET /payments` supports optional `sessionId` and `status` filters. Receipt numbers are returned as `RCP-<paymentId>`.

## Phase 7 availability

| Method | Endpoint | Access |
|---|---|---|
| `GET` | `/api/v1/dashboard/summary` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/reports/revenue` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/reports/sessions` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/reports/payments` | `ADMIN`, `ATTENDANT` |
| `GET` | `/api/v1/reports/occupancy` | `ADMIN`, `ATTENDANT` |

`GET /dashboard/summary` returns registered vehicle count, total capacity and occupancy of active facilities, active and completed session counts, daily/weekly/monthly revenue, revenue by payment method, the ten most recent payments and the ten most recent parking sessions.

`GET /reports/revenue` accepts `from`, `to` (ISO-8601 instants), `groupBy` (`DAY`, `WEEK` or `MONTH`, default `DAY`), `lotId` and `paymentMethod`. Buckets are keyed in the display time zone (`Africa/Nairobi`) using local dates, ISO weeks (`YYYY-Www`) or months (`YYYY-MM`). Revenue always comes from `SUCCESS` payments only.

`GET /reports/sessions` accepts `from`, `to`, `lotId`, `status`, `vehicleId` and `vehicleType`. `GET /reports/payments` accepts `from`, `to`, `lotId`, `method` and `status`, and also returns sessions in `AWAITING_PAYMENT` with a positive remaining balance. `GET /reports/occupancy` accepts `from`, `to` and `lotId` and returns current occupancy plus session counts per facility.

`/v3/api-docs` and Swagger UI are public. CORS preflight from `http://localhost:5173` is allowed.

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
