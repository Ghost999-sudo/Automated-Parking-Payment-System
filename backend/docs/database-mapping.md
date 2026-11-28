# Database Mapping Notes

## Source of truth

The existing MariaDB schema `automated_parking_db` is the source of truth. It contains twelve InnoDB tables and must not be recreated.

Hibernate uses `spring.jpa.hibernate.ddl-auto=validate`. It never creates or updates tables in this database.

## Flyway

- Existing schema is baselined at version `1`.
- `flyway.baseline-on-migrate=true` and `flyway.baseline-version=1`.
- Migration scripts live in `src/main/resources/db/migration`.
- Future reviewed, non-destructive changes must start at `V2__`.
- No migration recreates the twelve existing tables.

## Important schema details for entity mapping

| Schema feature | Implementation note |
|---|---|
| `parking_sessions.active_vehicle_id` | Stored generated column. Leave unmapped or map strictly read-only. Never write to it from Hibernate. |
| `UNIQUE (lot_id, active_vehicle_id)` | Database enforcement of one active session per vehicle per facility. Service logic must still give clear conflict errors. |
| `ENUM` columns | MariaDB reports these as JDBC `VARCHAR`; all enums are mapped with `@Enumerated(EnumType.STRING)` and validated by Hibernate. This includes `users.role/status`, `vehicles.vehicle_type` and `parking_lots.status`. |
| `users.email` | Unique and normalized to lower case in the service layer. Duplicate emails return `EMAIL_ALREADY_EXISTS`. |
| `users.password_hash` | BCrypt hash only; never included in DTOs or API responses. |
| `vehicles.plate_number` | Unique. Service layer trims, upper-cases and removes internal whitespace before storage, duplicate checks and search. |
| `vehicles.owner_id` | Optional FK to `users.user_id`. The service only accepts an active user with role `OWNER`; vehicles without an owner remain valid. |
| `audit_logs.details`, `payment_callbacks.payload` | `LONGTEXT` with `CHECK (json_valid(...))`. `AuditService` serializes a map to valid JSON before writing. |
| `TIMESTAMP` vs `DATETIME` | JDBC session is UTC; `Clock` is UTC; display in Africa/Nairobi at the API boundary. |
| Database-managed timestamp columns | Mapped read-only (`insertable=false`, `updatable=false`). Services call `EntityRefresher` after writes to load database-generated values because MariaDB 10.4 does not support Hibernate's `RETURNING` clause. |
| Nullable unique columns | Multiple `NULL` values are allowed by MariaDB; services must generate keys explicitly. |
| Foreign keys | `ON UPDATE CASCADE`, no `ON DELETE CASCADE`. Never delete historical or financial records. |
| Capacity | `total_capacity > 0` is checked by the database. Phase 3 reports occupancy by counting sessions with status `ACTIVE` or `AWAITING_PAYMENT`; Phase 5 will add transactional row locking for check-in. |
| Pricing snapshots | `parking_sessions` stores hourly rate, grace period and billing increment at entry time. |

## Test schema

`automated_parking_db_test` is a separate, empty schema copied from the production schema definition only. Tests never connect to `automated_parking_db`.
