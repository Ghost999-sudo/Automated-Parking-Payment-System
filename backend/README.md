# Automated Parking Management Backend

Spring Boot backend for the Automated Parking Management and Payment System.

- Java 26
- Spring Boot 4.2.0
- MariaDB 10.4.32 via MariaDB Connector/J
- Spring Data JPA / Hibernate with `ddl-auto=validate`
- Flyway with a baseline of the existing schema
- Spring Security with stateless JWT authentication (Phase 2 implementation)
- Springdoc OpenAPI 3

The authoritative functional reference is [`../backend.md`](../backend.md). The live database reference is [`../database.md`](../database.md).

## Current status

Phases 1 through 7 are implemented.

Phase 1 (backend foundation):

- Environment-driven datasource configuration
- Hibernate schema validation
- Flyway baseline strategy; no schema recreation
- Common API response and error contracts
- Centralized exception handling
- CORS for `http://localhost:5173`
- Security filter chain with JSON `401`/`403` responses and BCrypt encoder
- OpenAPI/Swagger UI
- Isolated MariaDB test schema support

Phase 2 (authentication and user management):

- `users` entity and repository mapped to the existing table
- BCrypt password verification and hashed user creation
- Stateless JWT access tokens with issuer, expiry and user-id claims
- Login, logout and authenticated-user endpoints
- Role-based authorization (`ADMIN`, `ATTENDANT`, `OWNER`)
- Immediate token rejection when a user is deactivated
- User list/create/read/update/status endpoints for administrators
- Audit records for login and user-management actions
- Opt-in environment-driven bootstrap administrator

Phase 3 (vehicle and facility management):

- Vehicle registration, search, retrieval and update
- Registration-number normalization and duplicate-plate protection
- Optional active-owner association with validation
- Owner-scoped vehicle visibility for `OWNER` users
- Parking-facility create, read, update and status management
- Occupancy calculated from active parking sessions
- Audit records for vehicle and facility changes
- Role enforcement for `ADMIN`, `ATTENDANT` and `OWNER`

Phase 4 (pricing management):

- Pricing-rule create, read, update and status endpoints
- Vehicle-category-specific hourly rates
- Grace-period and billing-increment validation
- Effective-date windows with overlap protection per facility and vehicle category
- Audit records for pricing changes
- Session pricing snapshots remain unchanged when a rule is edited

Phase 5 (parking sessions and QR tickets):

- Vehicle check-in with backend-generated entry timestamps
- Pessimistic facility locking so concurrent check-ins cannot exceed capacity
- Duplicate active-session prevention per vehicle and facility
- Applicable pricing-rule lookup with immutable rate/grace/increment snapshots
- Checkout quotations using the documented grace-period and increment formula
- Session completion that records the exit time and locks the session
- Cryptographically secure QR tokens stored as SHA-256 hashes (never plaintext)
- QR ticket generation via ZXing, validation, reissue and invalidation
- Ticket event history and audit records for all session/ticket actions
- Owner-scoped session and vehicle-history visibility

Phase 6 (payments and wallet):

- M-Pesa STK-push initiation through a real Daraja client with a deterministic simulated gateway for local/offline testing
- Cash payments recorded by authorized staff with receipt numbers
- Owner wallet payments with row locking and atomic balance/ledger updates
- Wallet deposits credited only after verified provider callbacks
- Idempotent callback processing protected by a shared secret from the environment
- Callback amount/reference verification; mismatched or failed callbacks never mark payments successful
- Multiple payment attempts with a cap on the successful total
- Session completion gated on verified successful payments covering the quoted fee
- Owner-scoped payment visibility; financial records are never deleted

Phase 7 (dashboard and reports):

- Administrator/attendant dashboard with live vehicle, capacity, occupancy and session counts
- Daily, weekly and monthly revenue derived strictly from successful payment records
- Revenue grouping by day, ISO week or month with facility and payment-method filters
- Parking session reports with date range, facility, status, vehicle and vehicle-type filters
- Payment reports that include failed attempts and outstanding balances
- Occupancy reports per facility with current and period figures
- All reporting is read-only and uses the isolated test schema in tests

## Documentation

- [Architecture](docs/architecture.md)
- [Database mapping](docs/database-mapping.md)
- [API endpoints](docs/api-endpoints.md)
- [Environment configuration](docs/environment.md)
- [Setup and execution](docs/setup.md)
- [Testing](docs/testing.md)

## Quick start

1. Copy `.env.example` to `.env` and fill in database and JWT values.
2. Start MariaDB through XAMPP.
3. Ensure `automated_parking_db` exists and is untouched.
4. To create the first administrator, set `BOOTSTRAP_ADMIN_ENABLED=true` and fill in the three `BOOTSTRAP_ADMIN_*` values. Disable it again after the first startup.
5. Run `mvn spring-boot:run` from this directory.
6. Open `http://localhost:8080/swagger-ui.html`.

Tests must use the separate empty `automated_parking_db_test` schema. See [testing](docs/testing.md).
