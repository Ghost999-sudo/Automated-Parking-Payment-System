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

`GET /vehicles/{id}/sessions` remains unimplemented until the parking-session phase.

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
