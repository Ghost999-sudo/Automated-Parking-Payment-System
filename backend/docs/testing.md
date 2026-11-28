# Testing

## Test database

Tests use `automated_parking_db_test`, created once from the schema definition of `automated_parking_db` with no data.

Never point tests at `automated_parking_db`.

To recreate the empty test schema if needed:

```powershell
& 'C:\xampp\mysql\bin\mysql.exe' -u root -e "CREATE DATABASE IF NOT EXISTS automated_parking_db_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
$sql = Join-Path $env:TEMP 'parking_schema_only.sql'
& 'C:\xampp\mysql\bin\mysqldump.exe' -u root --no-data --skip-add-drop-table --compact --result-file=$sql automated_parking_db
$content = "SET FOREIGN_KEY_CHECKS=0;" + [Environment]::NewLine + (Get-Content -LiteralPath $sql -Raw) + [Environment]::NewLine + "SET FOREIGN_KEY_CHECKS=1;"
$content | & 'C:\xampp\mysql\bin\mysql.exe' -u root automated_parking_db_test
```

Use a dedicated test-only MariaDB account. `root` often authenticates over the local socket and is rejected over JDBC/TCP. Grant this account privileges only on the test schema:

```powershell
& 'C:\xampp\mysql\bin\mysql.exe' -u root -e "CREATE USER IF NOT EXISTS 'parking_test'@'localhost' IDENTIFIED BY 'replace-with-local-test-password'; GRANT ALL PRIVILEGES ON automated_parking_db_test.* TO 'parking_test'@'localhost'; FLUSH PRIVILEGES;"
```

## Running tests

Set test credentials in the environment:

```powershell
$env:TEST_DB_USERNAME = 'parking_test'
$env:TEST_DB_PASSWORD = 'replace-with-local-test-password'
$env:TEST_JWT_SECRET = 'a-long-random-test-only-secret'
mvn test
```

If MariaDB reports that its `mysql.db` grant table is corrupt, repair it with `REPAIR TABLE mysql.db;` before granting privileges.

## Coverage

- Application context loads against the isolated schema
- Hibernate validation is enabled
- Flyway baselines at version `1`
- JDBC session time zone is UTC
- Unauthenticated protected requests return JSON `401`
- Authenticated requests are not rejected by the security filter chain
- Swagger/OpenAPI documentation is public
- React-origin CORS preflight succeeds
- BCrypt password encoding works
- Common success/error response contracts behave correctly
- Unexpected exception messages are not leaked to clients
- Login issues a valid bearer token and never exposes password hashes
- Invalid passwords and inactive users are rejected
- Failed login attempts are written to the audit log
- Authenticated-user lookup works with a JWT
- Tampered tokens are rejected
- Owners cannot access administrator user endpoints
- Administrators can create users with BCrypt-hashed passwords
- Duplicate email addresses return a conflict
- Deactivation immediately revokes an existing token
- Logout returns the expected success response

Phase 3 coverage:

- Vehicle registration normalizes plate numbers and records audit entries
- Duplicate registration numbers return a conflict
- Owners only see vehicles associated with their account
- Attendants can register vehicles but cannot create facilities
- A vehicle owner must be an active `OWNER` account
- Administrators can create and update facilities, including status changes
- Occupancy counts only active or awaiting-payment sessions

Phase 4 coverage:

- Administrators can create, update and change the status of pricing rules
- Effective dates are displayed in Africa/Nairobi
- Overlapping periods for the same facility and vehicle category return a conflict
- Adjacent periods and different vehicle categories are allowed
- Invalid periods and invalid rate values are rejected
- Attendants can read pricing rules but cannot modify them
- Editing a pricing rule leaves existing session snapshots unchanged

Phase 5 coverage:

- Attendants can check in a vehicle and receive a QR ticket with a PNG data URI
- Ticket events record token generation
- A vehicle cannot have two active sessions at the same facility
- A full or inactive facility rejects check-in
- Check-in without an applicable pricing rule is rejected
- Checkout quotations apply the grace-period and increment formula
- Completing a session records the exit time and prevents further quotations
- Invalid, invalidated and reissued tokens are rejected by validation
- Reissuing invalidates the previous token and records both events
- Completed sessions cannot have tickets reissued
- Owners only see their own sessions and vehicle history

Phase 6 coverage:

- Cash payments record the responsible attendant and permit session completion
- A fully paid session cannot accept another payment or quotation
- Wallet deposits are credited only after a verified callback and write a ledger entry
- Wallet parking deductions keep balance and ledger consistent
- Insufficient wallet balance prevents payment and leaves the session incomplete
- Failed M-Pesa callbacks do not complete sessions
- Verified M-Pesa callbacks allow completion; duplicate callbacks are ignored
- Callback amount mismatches mark attempts as FAILED
- Callbacks without the shared secret are rejected
- Owners cannot see other owners' payments, record cash or pay from staff wallets

Phase 7 coverage:

- Dashboard totals match seeded vehicles, capacity, occupancy, active/completed sessions and successful payments
- Daily, weekly and monthly revenue agree with the underlying cash payment
- Revenue buckets group by day, ISO week and month and honor facility/payment-method filters
- Session reports filter by status, facility and vehicle type
- Payment reports include failed attempts and list sessions with outstanding balances
- Occupancy reports show per-facility capacity and current usage
- Owners are forbidden from dashboard and report endpoints

Tests seed temporary users, vehicles, facilities, pricing rules, sessions, tickets, payments and wallets in the isolated schema and clean every dependent table in FK-safe order before each test. M-Pesa runs in deterministic simulated mode during tests; no external network calls are made.

Future phases will add transaction-rollback and concurrency tests.
