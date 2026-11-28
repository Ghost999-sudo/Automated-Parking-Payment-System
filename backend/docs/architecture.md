# Backend Architecture

## Style

The application is a modular monolith under `com.parking`. It has one deployable Spring Boot application and no microservices.

Planned functional modules:

`config`, `common`, `auth`, `user`, `vehicle`, `parkinglot`, `pricing`, `session`, `ticket`, `payment`, `wallet`, `dashboard`, `report`, `audit`.

Each module may contain controllers, services, repositories, entities, DTOs, mappers and module-specific exceptions. Only layers needed by that module are created.

## Layering rules

- Controllers only translate HTTP to service calls and back.
- Services own business rules and transactions.
- Repositories own persistence.
- DTOs are used for requests and responses; entities are never returned directly.
- Dependencies are injected through constructors.
- Controllers contain no business logic.

## Phase 1 components

| Component | Responsibility |
|---|---|
| `ApplicationConfig` | UTC `Clock` bean and EAT display zone bean |
| `CorsConfig` / `CorsProperties` | CORS policy for the React frontend |
| `JwtProperties` | Environment-backed JWT settings |
| `SecurityConfig` | Stateless filter chain, BCrypt encoder, public Swagger/auth-login paths |
| `RestAuthenticationEntryPoint` | JSON `401` response for unauthenticated requests |
| `RestAccessDeniedHandler` | JSON `403` response for authenticated but forbidden requests |
| `OpenApiConfig` | Bearer-token security scheme and API metadata |
| `ApiResponse` / `ErrorResponse` | Consistent JSON envelopes |
| `GlobalExceptionHandler` | Central mapping of exceptions to safe HTTP responses |
| `ApiPaths` | Shared `/api/v1` base path constant |

## Phase 2 components

| Component | Responsibility |
|---|---|
| `User` / `UserRole` / `UserStatus` | JPA mapping of the existing `users` table |
| `UserRepository` | Email lookup and uniqueness checks |
| `UserService` | User creation, updates, status changes and conflict rules |
| `AuthenticationService` | Login credential checks and authenticated-user lookup |
| `JwtTokenService` | JWT signing, claim generation and claim validation |
| `JwtAuthenticationFilter` | Bearer-token extraction, current-user lookup and security-context setup |
| `AuthController` | Login, logout and authenticated-user endpoints |
| `UserController` | Administrator user-management endpoints |
| `AuditService` | JSON-valid audit records for authentication and user actions |
| `BootstrapAdminInitializer` | Optional first-run administrator from environment variables |

## Phase 3 components

| Component | Responsibility |
|---|---|
| `Vehicle` / `VehicleType` | JPA mapping of the existing `vehicles` table |
| `VehicleRepository` | Plate lookup, duplicate checks and owner-based filtering |
| `VehicleService` | Plate normalization, owner validation and vehicle business rules |
| `VehicleController` | Vehicle registration, search, retrieval and update endpoints |
| `ParkingLot` / `ParkingLotStatus` | JPA mapping of the existing `parking_lots` table |
| `ParkingLotRepository` | Facility persistence and native active-session count |
| `ParkingLotService` | Facility CRUD rules and occupancy calculation |
| `ParkingLotController` | Facility management and occupancy endpoints |
| `CurrentUserProvider` | Shared resolver for the authenticated JWT principal |
| `EntityRefresher` | Reloads database-managed timestamp columns after writes |

## Phase 4 components

| Component | Responsibility |
|---|---|
| `PricingRule` / `PricingRuleStatus` | JPA mapping of the existing `pricing_rules` table |
| `PricingRuleRepository` | Rule persistence and effective-period overlap query |
| `PricingRuleService` | Rate validation, period validation, overlap checks and audit records |
| `PricingRuleController` | Pricing-rule CRUD and status endpoints |

## Phase 5 components

| Component | Responsibility |
|---|---|
| `ParkingSession` / `ParkingSessionStatus` | JPA mapping of the existing `parking_sessions` table; the generated column is unmapped |
| `ParkingSessionRepository` | Active-session lookups, vehicle history and token-hash lookup |
| `SessionService` | Check-in, capacity locking, pricing snapshots, quotations and completion |
| `SessionController` | Session and vehicle-history endpoints |
| `TicketEvent` / `TicketEventType` | JPA mapping of the existing `ticket_events` table |
| `TicketService` | Secure token generation, SHA-256 hashing, ZXing QR encoding and ticket lifecycle |
| `TicketController` | Ticket generation, validation, reissue and invalidation endpoints |

## Phase 6 components

| Component | Responsibility |
|---|---|
| `Payment` / `PaymentMethod` / `PaymentStatus` | JPA mapping of payment attempts; status transitions preserve all attempts |
| `PaymentRepository` | Session/owner lookups and successful-amount aggregation |
| `PaymentCallback` / `CallbackProcessingStatus` | Idempotent provider callback records with JSON payloads |
| `MpesaGateway` | Provider boundary; `DarajaMpesaGateway` for real STK push, `SimulatedMpesaGateway` for offline use |
| `PaymentService` | Payment initiation, cash recording, callback verification and owner scoping |
| `PaymentController` | Payment endpoints and public callback endpoint |
| `Wallet` / `WalletTransaction` | One wallet per owner and its append-only ledger |
| `WalletService` | Locked balance changes with matching ledger entries in the same transaction |
| `WalletController` | Wallet balance, history and deposit initiation endpoints |

Session completion is gated on the sum of `SUCCESS` payments covering `calculated_fee`. Wallet balance changes and their ledger entry share one database transaction, and a locked wallet row prevents concurrent overdrafts.

## Phase 7 components

| Component | Responsibility |
|---|---|
| `ReportService` | Read-only dashboard and report queries over existing entities, using JPA Specifications for filters |
| `ReportController` | Dashboard and report endpoints |
| `DashboardSummaryResponse`, `RevenueReportResponse`, `SessionReportResponse`, `PaymentReportResponse`, `OccupancyReportResponse` | Typed report payloads |
| `RevenueBucket`, `OutstandingPaymentResponse`, `OccupancyLotResponse` | Grouped and per-facility report rows |

All reports derive revenue from `SUCCESS` payments only, never from quotes or client-declared status. Buckets are grouped in the display time zone while instants remain UTC at the storage layer.

## Time policy

- Backend-generated timestamps use a UTC `Clock`.
- JDBC sessions pin `time_zone='+00:00'`.
- Hibernate uses `jdbc.time_zone=UTC`.
- Domain response timestamps are converted to Africa/Nairobi at the API boundary.
- The common response envelope timestamp remains UTC.

## Security boundary

All `/api/v1/**` endpoints require authentication by default. Only login, Swagger/OpenAPI paths, CORS preflight, `/error` and the provider callback endpoint are public. The callback endpoint requires a shared secret instead of a JWT.

| Path | Access |
|---|---|
| `/api/v1/users/**` | `ADMIN` |
| `/api/v1/vehicles/**` reads | `ADMIN`, `ATTENDANT`, `OWNER` (owners are scoped to their own vehicles) |
| `/api/v1/vehicles/**` writes | `ADMIN`, `ATTENDANT` |
| `/api/v1/parking-lots/**` reads | `ADMIN`, `ATTENDANT` |
| `/api/v1/parking-lots/**` writes | `ADMIN` |
| `/api/v1/pricing-rules/**` reads | `ADMIN`, `ATTENDANT` |
| `/api/v1/pricing-rules/**` writes | `ADMIN` |
| `/api/v1/sessions/**` reads | `ADMIN`, `ATTENDANT`, `OWNER` (owners are scoped to their own vehicles) |
| `/api/v1/sessions/**` writes | `ADMIN`, `ATTENDANT` |
| `/api/v1/tickets/**` | `ADMIN`, `ATTENDANT` |
| `/api/v1/payments/callback` | public, shared secret required |
| `/api/v1/payments` reads | `ADMIN`, `ATTENDANT`, `OWNER` (owners are scoped) |
| `/api/v1/payments/mpesa` | `ADMIN`, `ATTENDANT`, owning `OWNER` |
| `/api/v1/payments/wallet` | owning `OWNER` |
| `/api/v1/payments/cash` | `ADMIN`, `ATTENDANT` |
| `/api/v1/wallet/**` | `OWNER` (own wallet only) |
| `/api/v1/dashboard/**` | `ADMIN`, `ATTENDANT` |
| `/api/v1/reports/**` | `ADMIN`, `ATTENDANT` |

Every JWT request resolves the current user from the database, so deactivation or role changes take effect immediately. Passwords are hashed with BCrypt. JWT secret and all database credentials are supplied through environment variables and are never committed.
