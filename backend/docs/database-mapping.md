# Database Mapping Notes

## Source of truth

The existing MariaDB schema `automated_parking_db` is the source of truth. It contains twelve original InnoDB tables, which must not be recreated, plus the reviewed `V2__wallet_deposit_requests.sql` addition used to verify wallet deposits before crediting.

Hibernate uses `spring.jpa.hibernate.ddl-auto=validate`. It never creates or updates tables in this database.

## Flyway

- Existing schema is baselined at version `1`.
- `flyway.baseline-on-migrate=true` and `flyway.baseline-version=1`.
- Migration scripts live in `src/main/resources/db/migration`.
- Future reviewed, non-destructive changes must start at `V2__`.
- No migration recreates the twelve existing tables.
- `V2__wallet_deposit_requests.sql` adds a deposit-attempt table only; it does not alter or delete existing data.
- `V3__payment_provider_receipt.sql` adds nullable `payments.provider_receipt`; it does not alter or delete existing payment rows. Flyway applies it before Hibernate validation, so production startup requires the migration to run under the configured Flyway account.

## Important schema details for entity mapping

| Schema feature | Implementation note |
|---|---|
| `parking_sessions.active_vehicle_id` | Stored generated column. Leave unmapped or map strictly read-only. Never write to it from Hibernate. |
| `UNIQUE (lot_id, active_vehicle_id)` | Database enforcement of one active session per vehicle per facility. Service logic must still give clear conflict errors. |
| `ENUM` columns | MariaDB reports these as JDBC `VARCHAR`; all enums are mapped with `@Enumerated(EnumType.STRING)` and validated by Hibernate. This includes `users.role/status`, `vehicles.vehicle_type`, `parking_lots.status`, `pricing_rules.vehicle_type/status`, `parking_sessions.status`, `ticket_events.event_type`, `payments.payment_method/status`, `wallets.status`, `wallet_transactions.transaction_type` and `payment_callbacks.processing_status`. |
| `users.email` | Unique and normalized to lower case in the service layer. Duplicate emails return `EMAIL_ALREADY_EXISTS`. |
| `users.password_hash` | BCrypt hash only; never included in DTOs or API responses. |
| `vehicles.plate_number` | Unique. Service layer trims, upper-cases and removes internal whitespace before storage, duplicate checks and search. |
| `vehicles.owner_id` | Optional FK to `users.user_id`. The service only accepts an active user with role `OWNER`; vehicles without an owner remain valid. |
| `pricing_rules.hourly_rate` | `DECIMAL(12,2)` mapped to `BigDecimal`. Monetary values are KES and never use floating-point types. |
| `pricing_rules.effective_from/until` | `DATETIME` mapped to `Instant` with the UTC JDBC session. Periods are half-open; a null end means indefinite. |
| `pricing_rules` overlap rule | Service and repository reject overlapping effective periods for the same `lot_id` and `vehicle_type`. Adjacent periods are allowed. |
| `parking_sessions.ticket_token_hash` | Unique nullable `CHAR(64)`. Only the SHA-256 hex hash of a cryptographically random token is stored; the plaintext token is returned once to the caller. |
| `parking_sessions` pricing snapshots | Rate, grace period, increment and rule reference are copied at entry time and never changed by later pricing edits. |
| `ticket_events.token_hash` | Unique `CHAR(64)`, so each token appears at most once. `GENERATED` and `REISSUED` events store real token hashes; `INVALIDATED` events store a unique marker while the invalidated hash is recorded in the audit log. |
| `payments` | `idempotency_key` and `provider_reference` are unique. Failed and reversed attempts are preserved; the successful total per session must never exceed `calculated_fee`. |
| `wallets.owner_id` | Unique FK; one wallet per owner. The wallet row is locked with `PESSIMISTIC_WRITE` for every balance change. |
| `wallet_transactions.reference_code` | Unique ledger key. Deposits use the provider event ID, so a duplicate callback cannot credit the wallet twice. Balance and ledger writes share one transaction. |
| `wallet_deposit_requests` | Review-deposit attempts are persisted before STK push. A callback is applied only when its checkout reference, account reference and amount match the pending request; the request row is locked while processing. |
| `payment_callbacks` | Unique `(provider_name, provider_event_id)` makes provider callbacks idempotent. Raw JSON is stored in a `LONGTEXT` column with `json_valid`. |
| `audit_logs.details`, `payment_callbacks.payload` | `LONGTEXT` with `CHECK (json_valid(...))`. `AuditService` serializes a map to valid JSON before writing. |
| `TIMESTAMP` vs `DATETIME` | JDBC session is UTC; `Clock` is UTC; display in Africa/Nairobi at the API boundary. |
| Database-managed timestamp columns | Mapped read-only (`insertable=false`, `updatable=false`). Services call `EntityRefresher` after writes to load database-generated values because MariaDB 10.4 does not support Hibernate's `RETURNING` clause. |
| Nullable unique columns | Multiple `NULL` values are allowed by MariaDB; services must generate keys explicitly. |
| Foreign keys | `ON UPDATE CASCADE`, no `ON DELETE CASCADE`. Never delete historical or financial records. |
| Capacity | `total_capacity > 0` is checked by the database. Occupancy counts sessions with status `ACTIVE` or `AWAITING_PAYMENT`. Check-in takes a pessimistic write lock on the facility row so concurrent entries cannot exceed capacity. |
| Dashboard and reports | Computed read-only from the existing tables; no reporting tables were added. Revenue uses `payments` rows with status `SUCCESS`, occupancy uses active `parking_lots` plus open `parking_sessions`, and outstanding balances subtract successful payment amounts from `calculated_fee`. |

## Test schema

`automated_parking_db_test` is a separate, empty schema copied from the production schema definition only. Tests never connect to `automated_parking_db`.
