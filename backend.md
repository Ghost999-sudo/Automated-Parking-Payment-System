# AUTOMATED PARKING MANAGEMENT AND PAYMENT SYSTEM
# BACKEND TECHNICAL SPECIFICATION

**Document Type:** Software Backend Architecture and Development Specification  
**Project:** Automated Parking Management and Payment System  
**Backend Framework:** Spring Boot  
**Programming Language:** Java  
**Database:** MariaDB  
**API Architecture:** RESTful API  
**Version:** 1.0

---

## 1. PROJECT OVERVIEW

The Automated Parking Management and Payment System is a web-based application designed to automate parking facility operations.

The backend is responsible for managing vehicle registration, parking entry and exit, QR ticket identification, parking fee calculations, payment processing, prepaid wallets, parking capacity, user authentication, reporting and administrative activities.

The backend communicates with a React.js frontend through REST APIs and stores application data in a MariaDB relational database.

The initial implementation is a software prototype. Physical barriers, automated gate controllers, sensors and other parking hardware are outside the initial development scope.

### 1.1 Main Project Objectives

The backend must:

1. Manage administrator, attendant and optional vehicle-owner accounts.
2. Register and manage vehicles.
3. Record vehicle parking entry and exit.
4. Generate and validate QR parking tickets.
5. Calculate parking charges using configurable hourly rates.
6. Support M-Pesa, prepaid wallet and cash payments.
7. Monitor parking facility capacity and occupancy.
8. Generate operational and financial reports.
9. Maintain transaction records and audit logs.
10. Provide secure and reliable REST APIs for the frontend.

---

## 2. TECHNOLOGY STACK

| Component | Technology |
|---|---|
| Programming language | Java 26 |
| Backend framework | Spring Boot |
| Build management | Maven |
| API development | Spring Web |
| Database | MariaDB 10.4.32 |
| Database driver | MariaDB Connector/J |
| ORM | Hibernate |
| Persistence | Spring Data JPA |
| Authentication | Spring Security |
| Input validation | Jakarta Bean Validation |
| Database migrations | Flyway |
| QR generation | ZXing |
| API testing | Postman |
| Version control | Git |
| Development environment | Visual Studio Code |
| Operating system | Windows 10 |

Use dependency versions compatible with the generated Spring Boot project. Do not independently upgrade Spring Boot, Hibernate, Flyway or other dependencies without checking compatibility.

The database is hosted locally through XAMPP.

---

## 3. SYSTEM ARCHITECTURE

The system follows a modular monolithic architecture.

A single Spring Boot application contains separate functional modules. Each module has a clearly defined responsibility.

The frontend communicates with the backend through HTTP REST endpoints using JSON.

The backend communicates with MariaDB through Spring Data JPA and Hibernate.

### 3.1 Architecture Flow

React.js Frontend  
↓  
REST API / HTTP / JSON  
↓  
Spring Boot Controllers  
↓  
Service Layer  
↓  
Repository Layer  
↓  
Hibernate / JPA  
↓  
MariaDB Database

External payment communication:

Spring Boot Payment Service  
↓  
Safaricom Daraja API  
↓  
M-Pesa Payment Callback  
↓  
Payment Verification  
↓  
Payment Record Update

### 3.2 Architecture Requirements

- Use a modular monolithic architecture.
- Do not implement microservices.
- Keep controllers separate from business logic.
- Use service classes for business operations.
- Use repositories for database access.
- Use DTOs for API requests and responses.
- Use entity classes for database mapping.
- Use centralized exception handling.
- Use configuration classes for security, CORS and application settings.
- Implement transactional operations where data consistency is important.

---

## 4. BACKEND PACKAGE STRUCTURE

The backend project must use the root package:

`com.parking`

Recommended structure:

```text
automated-parking-backend/
│
├── src/
│   ├── main/
│   │   ├── java/com/parking/
│   │   │
│   │   ├── ParkingApplication.java
│   │   │
│   │   ├── config/
│   │   │   ├── SecurityConfig.java
│   │   │   ├── CorsConfig.java
│   │   │   └── ApplicationConfig.java
│   │   │
│   │   ├── common/
│   │   │   ├── response/
│   │   │   ├── exception/
│   │   │   ├── constants/
│   │   │   └── util/
│   │   │
│   │   ├── auth/
│   │   ├── user/
│   │   ├── vehicle/
│   │   ├── parkinglot/
│   │   ├── pricing/
│   │   ├── session/
│   │   ├── ticket/
│   │   ├── payment/
│   │   ├── wallet/
│   │   ├── dashboard/
│   │   ├── report/
│   │   └── audit/
│   │
│   └── resources/
│       ├── application.properties
│       └── db/migration/
│
├── src/test/java/com/parking/
│
├── .gitignore
├── .env.example
├── pom.xml
└── README.md
```

Each functional module should use the following structure where appropriate:

```text
module/
├── controller/
├── service/
├── repository/
├── entity/
├── dto/
├── mapper/
└── exception/
```

Not every module needs every folder. Avoid creating unnecessary empty classes or packages.

---

## 5. DATABASE ARCHITECTURE

The existing database is:

`automated_parking_db`

Database engine: MariaDB 10.4.32  
Storage engine: InnoDB  
Character set: utf8mb4

The database has already been created and contains twelve tables.

The backend must integrate with the existing schema.

### 5.1 Existing Database Tables

| Table | Responsibility |
|---|---|
| users | User accounts and roles |
| parking_lots | Parking facilities and capacity |
| vehicles | Vehicle registration and ownership |
| pricing_rules | Configurable parking charges |
| parking_sessions | Vehicle parking records |
| payments | Payment attempts and transaction records |
| wallets | Prepaid wallet accounts |
| wallet_transactions | Wallet financial ledger |
| audit_logs | System activity history |
| system_settings | Application settings |
| payment_callbacks | External payment callback records |
| ticket_events | QR ticket activity history |

### 5.2 Main Database Relationships

- One user can own multiple vehicles.
- One user can have one wallet.
- One parking facility can have multiple pricing rules.
- One parking facility can host multiple parking sessions.
- One vehicle can have multiple historical parking sessions.
- One pricing rule can apply to multiple parking sessions.
- One parking session can have multiple payment attempts.
- One wallet can have multiple wallet transactions.
- One payment can generate a wallet transaction.
- One payment can receive multiple callback events.
- One parking session can have multiple ticket events.
- One user can perform multiple audit actions.

### 5.3 Database Integration Requirements

The backend must:

1. Use the existing database.
2. Use MariaDB Connector/J.
3. Use Spring Data JPA.
4. Map entities to the existing table and column names.
5. Avoid automatically recreating the existing tables.
6. Use Hibernate schema validation.
7. Use Flyway for future schema changes.
8. Preserve historical records.
9. Avoid destructive database operations.
10. Use database transactions for important operations.

Use:

`spring.jpa.hibernate.ddl-auto=validate`

Do not use `create`, `create-drop` or `update` against the existing database.

The database already contains its initial twelve tables. Flyway must baseline the existing schema appropriately. Do not generate a migration that recreates those twelve tables.

**Important:** MariaDB 10.4.32 must be considered when choosing database-specific SQL features. Do not assume that every MySQL 8 feature is supported.

---

## 6. USER MANAGEMENT MODULE

The system supports three user roles:

### ADMIN

The administrator manages the entire parking facility and application.

Permissions:

- Log in and log out.
- Manage attendants.
- Register and manage vehicles.
- Configure parking facilities.
- Configure parking rates.
- Monitor parking sessions.
- View and manage payment records.
- View financial reports.
- View system activity logs.
- Manage application settings.

### ATTENDANT

The attendant handles daily parking operations.

Permissions:

- Log in and log out.
- Register vehicle entry.
- Search registered vehicles.
- Generate and issue QR tickets.
- Scan and validate QR tickets.
- Initiate checkout.
- Record authorized cash payments.
- View relevant active parking sessions.

Attendants must not modify administrative settings or manage administrator accounts.

### OWNER

The vehicle-owner role is optional.

Permissions:

- View associated vehicles.
- View personal parking history.
- View active parking sessions.
- View estimated parking charges.
- View wallet balance.
- View personal payment history.
- View receipts.

Drivers must not be required to register an account to use the basic parking service.

### Authentication Requirements

- Use Spring Security.
- Store passwords using BCrypt or an equivalent secure password hashing algorithm.
- Enforce role-based authorization on the backend.
- Prevent inactive users from logging in.
- Protect private endpoints.
- Never return password hashes in API responses.
- Use a secure token or session-based authentication strategy.
- Configure CORS for the React frontend.

---

## 7. VEHICLE MANAGEMENT MODULE

Responsibilities:

- Register vehicles.
- Update vehicle information.
- Search by registration number.
- Retrieve vehicle details.
- Retrieve vehicle parking history.
- Associate vehicles with optional owner accounts.

Rules:

1. Every registration number must be unique.
2. Normalize registration numbers before storing and searching.
3. Prevent duplicate vehicle registration.
4. A vehicle may exist without an associated owner account.
5. Preserve vehicles with historical parking sessions.

---

## 8. PARKING FACILITY MODULE

Responsibilities:

- Register parking facilities.
- Update facility details.
- Configure total capacity.
- Activate or deactivate facilities.
- Monitor current occupancy.
- Calculate available capacity.

Occupancy formula:

`Available Spaces = Total Capacity - Active Parking Sessions`

The system uses general parking capacity.

Do not introduce individually numbered parking slots or a parking_slots table.

Capacity management must use transactions and appropriate row locking to prevent concurrent entry requests from exceeding available capacity.

A facility must not accept new vehicles when it is full or inactive.

---

## 9. PRICING MODULE

Responsibilities:

- Create parking pricing rules.
- Update pricing configurations.
- Configure vehicle-specific hourly rates.
- Configure grace periods.
- Configure billing increments.
- Define pricing effective dates.
- Activate and deactivate pricing rules.

### Initial Billing Policy

The initial billing increment is 60 minutes.

The proposed formula is:

Billable Minutes = Maximum of (0, Total Parking Minutes - Grace Period)

Billable Hours = Ceiling (Billable Minutes / 60)

Parking Fee = Billable Hours × Hourly Rate

Example using KES 100 per hour and a 10-minute grace period:

| Parking Duration | Billable Hours | Fee |
|---|---:|---:|
| 8 minutes | 0 | KES 0 |
| 30 minutes | 1 | KES 100 |
| 60 minutes | 1 | KES 100 |
| 70 minutes | 1 | KES 100 |
| 71 minutes | 2 | KES 200 |
| 130 minutes | 2 | KES 200 |

The precise grace-period and rounding policy must be confirmed before implementation.

### Pricing Integrity

Each parking session must preserve:

- Applied hourly rate.
- Applied grace period.
- Applied billing increment.
- Applicable pricing rule reference.

Future pricing changes must not modify historical or active session pricing.

Prevent overlapping effective pricing periods for the same facility and vehicle category.

---

## 10. PARKING SESSION MODULE

Responsibilities:

- Register vehicle entry.
- Create parking sessions.
- Generate unique session identifiers.
- Retrieve active sessions.
- Validate parking tickets.
- Calculate parking duration.
- Calculate checkout fees.
- Record vehicle exit.
- Preserve historical sessions.

### Session States

The database uses:

- ACTIVE
- AWAITING_PAYMENT
- COMPLETED
- CANCELLED

Payment states are managed independently.

### Entry Process

1. Attendant identifies the vehicle.
2. Backend verifies the vehicle.
3. Backend checks that the parking facility is active.
4. Backend checks available capacity.
5. Backend verifies that the vehicle has no active session at that facility.
6. Backend records the entry timestamp.
7. Backend snapshots the applicable pricing information.
8. Backend generates a secure random QR ticket token.
9. Backend stores the token hash.
10. Backend creates a ticket event.
11. Backend returns the ticket information to the frontend.

Entry timestamps must be generated by the backend.

### Checkout Process

1. Attendant scans the QR ticket.
2. Backend validates the ticket.
3. Backend retrieves the active parking session.
4. Backend calculates parking duration.
5. Backend calculates the outstanding fee.
6. Backend returns a checkout quotation.
7. The selected payment method is processed.
8. Backend verifies successful payment.
9. Backend authorizes session completion.
10. Backend records the exit timestamp.

A failed payment must not complete the session.

The checkout quotation and payment operation must be separate operations.

---

## 11. QR TICKET MODULE

Responsibilities:

- Generate QR tickets.
- Validate QR tickets.
- Reissue QR tickets.
- Invalidate old tickets.
- Maintain ticket event history.

Requirements:

- Generate cryptographically secure random tokens.
- Store SHA-256 hashes rather than plaintext tokens.
- Never place personal information inside the QR payload.
- Ensure each active ticket token is unique.
- Invalidate previously issued tokens when a ticket is replaced.
- Prevent completed or cancelled sessions from being checked out again.
- Support digital ticket display and printable tickets.

Use ZXing for QR code generation.

The QR ticket must identify a parking session without exposing internal database identifiers unnecessarily.

---

## 12. PAYMENT MODULE

The system supports:

1. M-Pesa.
2. Prepaid wallet.
3. Cash/manual payments.

### M-Pesa

Use the official Safaricom Daraja API.

Developer portal:

https://developer.safaricom.co.ke/

Responsibilities:

- Initiate payment requests.
- Validate payment details.
- Store payment attempts.
- Receive callbacks.
- Verify callback references and amounts.
- Update payment status.
- Handle duplicate callbacks.
- Maintain payment history.

Never trust the frontend to declare an M-Pesa transaction successful.

Callbacks must be processed idempotently.

### Wallet Payments

Responsibilities:

- Retrieve wallet balance.
- Verify available funds.
- Deduct wallet balance.
- Create wallet ledger entry.
- Associate the transaction with the parking payment.

The wallet balance and ledger must be updated in the same database transaction.

### Cash Payments

Responsibilities:

- Record cash payments.
- Record the attendant responsible.
- Record the payment amount.
- Record the payment timestamp.
- Generate payment receipts.

Only authorized attendants and administrators may record cash payments.

### Payment Statuses

- INITIATED
- PENDING
- SUCCESS
- FAILED
- REVERSED

Do not delete failed or reversed financial records.

Support multiple payment attempts while ensuring the successful total does not exceed the amount due.

---

## 13. WALLET MODULE

Responsibilities:

- Create wallet accounts.
- Retrieve wallet balances.
- Process deposits.
- Process parking deductions.
- Process refunds.
- Retrieve wallet transaction history.

Rules:

- One wallet per registered owner.
- Wallet balances cannot be negative.
- Every financial movement must create a ledger entry.
- Use transactions and row locking for deductions.
- Wallet balance must reconcile with its transaction ledger.
- Preserve financial history.

---

## 14. DASHBOARD MODULE

The administrator dashboard must provide:

- Total registered vehicles.
- Current occupied capacity.
- Available parking spaces.
- Active parking sessions.
- Completed parking sessions.
- Daily revenue.
- Weekly revenue.
- Monthly revenue.
- Revenue grouped by payment method.
- Recent transactions.
- Recent parking activity.

Dashboard figures must be calculated from reliable database records.

---

## 15. REPORTING MODULE

The system must support:

- Daily revenue reports.
- Weekly revenue reports.
- Monthly revenue reports.
- Parking session reports.
- Vehicle parking history.
- Payment method reports.
- Failed payment reports.
- Outstanding payment reports.
- Occupancy reports.

Provide filtering by date range, facility, payment method and other relevant parameters.

CSV or PDF export can be implemented after the core reporting endpoints are functional.

---

## 16. AUDIT MODULE

Record important activities, including:

- User login.
- Vehicle registration.
- Vehicle updates.
- Parking entry.
- Ticket generation.
- Ticket reissuance.
- Parking checkout.
- Payment processing.
- Cash payment recording.
- Pricing changes.
- User management.
- Facility configuration.

Audit records should contain:

- User ID where applicable.
- Action.
- Entity type.
- Entity ID.
- Relevant details.
- IP address where available.
- Timestamp.

Audit records must not be editable through ordinary application operations.

---

## 17. API DESIGN

All application endpoints should use the base path:

`/api/v1`

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/login | Authenticate user |
| POST | /auth/logout | End authentication |
| GET | /auth/me | Retrieve authenticated user |

### Users

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /users | List users |
| POST | /users | Create user |
| GET | /users/{id} | Retrieve user |
| PUT | /users/{id} | Update user |
| PATCH | /users/{id}/status | Activate/deactivate user |

### Vehicles

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /vehicles | List vehicles |
| POST | /vehicles | Register vehicle |
| GET | /vehicles/{id} | Retrieve vehicle |
| PUT | /vehicles/{id} | Update vehicle |
| GET | /vehicles/{id}/sessions | Vehicle parking history |

### Parking Facilities

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /parking-lots | List facilities |
| POST | /parking-lots | Create facility |
| GET | /parking-lots/{id} | Retrieve facility |
| PUT | /parking-lots/{id} | Update facility |
| GET | /parking-lots/{id}/occupancy | Facility occupancy |

### Pricing

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /pricing-rules | Retrieve pricing rules |
| POST | /pricing-rules | Create pricing rule |
| PUT | /pricing-rules/{id} | Update pricing rule |
| PATCH | /pricing-rules/{id}/status | Change rule status |

### Parking Sessions

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /sessions/check-in | Register entry |
| GET | /sessions/active | Retrieve active sessions |
| GET | /sessions/{id} | Retrieve session |
| POST | /sessions/{id}/checkout-quote | Calculate checkout quotation |
| POST | /sessions/{id}/complete | Complete authorized checkout |

### Tickets

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /tickets/generate | Generate QR ticket |
| GET | /tickets/validate/{token} | Validate ticket |
| POST | /tickets/{id}/reissue | Reissue ticket |
| POST | /tickets/{id}/invalidate | Invalidate ticket |

### Payments

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /payments/mpesa | Initiate M-Pesa payment |
| POST | /payments/wallet | Pay using wallet |
| POST | /payments/cash | Record cash payment |
| POST | /payments/callback | Receive provider callback |
| GET | /payments | Retrieve payments |
| GET | /payments/{id} | Retrieve payment |

### Wallet

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /wallet | Retrieve own wallet |
| GET | /wallet/transactions | Retrieve wallet history |
| POST | /wallet/deposit | Initiate wallet deposit |

### Dashboard and Reports

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /dashboard/summary | Dashboard summary |
| GET | /reports/revenue | Revenue report |
| GET | /reports/sessions | Parking session report |
| GET | /reports/payments | Payment report |
| GET | /reports/occupancy | Occupancy report |

Endpoint permissions must be enforced according to user roles.

The API list is an initial contract. Refine request and response DTOs during implementation and document the final endpoints.

---

## 18. API RESPONSE STANDARDS

Use consistent JSON response structures.

Example successful response:

```json
{
  "success": true,
  "message": "Vehicle registered successfully",
  "data": {
    "vehicleId": 1,
    "plateNumber": "KDA123A",
    "vehicleType": "SEDAN"
  },
  "timestamp": "2026-11-28T07:30:00Z"
}
```

Example error response:

```json
{
  "success": false,
  "message": "Vehicle already registered",
  "errorCode": "VEHICLE_ALREADY_EXISTS",
  "timestamp": "2026-11-28T07:30:00Z"
}
```

Use appropriate HTTP status codes.

Examples:

- 200 OK
- 201 Created
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden
- 404 Not Found
- 409 Conflict
- 422 Unprocessable Entity
- 500 Internal Server Error

Never expose stack traces, database credentials or sensitive internal details in API responses.

---

## 19. NON-FUNCTIONAL REQUIREMENTS

### Security

- Secure password hashing.
- Role-based authorization.
- Input validation.
- Secure configuration management.
- Protection against SQL injection.
- Secure payment processing.
- Restricted access to financial records.
- Proper CORS configuration.
- Safe handling of QR tokens.

### Reliability

- Use database transactions for financial operations.
- Prevent duplicate payment processing.
- Prevent duplicate active parking sessions.
- Handle payment provider failures.
- Preserve historical records.
- Support database backups.

### Performance

- Use pagination for large collections.
- Add appropriate database indexes.
- Avoid unnecessary database queries.
- Use efficient dashboard aggregation.
- Target ordinary dashboard and API response times of approximately two seconds under prototype test conditions, subject to the hardware and workload.

### Maintainability

- Follow modular package organization.
- Use clear class and method names.
- Keep business logic out of controllers.
- Document important business rules.
- Write automated tests.
- Use Git for version control.

### Time Handling

- Store timestamps consistently in UTC.
- Display dates and times in Africa/Nairobi time.
- Use server-generated timestamps for parking entry and exit.

---

## 20. DEVELOPMENT PHASES

### Phase 1: Backend Foundation

- Project configuration.
- Database connection.
- Common API response structure.
- Global exception handling.
- Security configuration.
- CORS configuration.
- Flyway baseline and migration strategy.

### Phase 2: Authentication and User Management

- User entity.
- User repository.
- Authentication service.
- Login and logout.
- Role-based authorization.
- User management endpoints.

### Phase 3: Vehicle and Facility Management

- Vehicle registration.
- Vehicle search.
- Vehicle updates.
- Parking facility management.
- Capacity management.

### Phase 4: Pricing Management

- Pricing rules.
- Effective dates.
- Vehicle categories.
- Pricing validation.
- Historical pricing snapshots.

### Phase 5: Parking Sessions and QR Tickets

- Vehicle check-in.
- Session management.
- QR generation.
- QR validation.
- Checkout quotation.
- Session completion.

### Phase 6: Payment and Wallet Management

- Cash payments.
- Wallet payments.
- M-Pesa integration.
- Callback verification.
- Payment history.
- Refund and reversal handling.

### Phase 7: Dashboard and Reports

- Occupancy summaries.
- Revenue calculations.
- Payment summaries.
- Session reports.
- Financial reports.

### Phase 8: Testing and Integration

- Unit testing.
- Integration testing.
- API testing.
- Security testing.
- Database integrity testing.
- React frontend integration.

---

## 21. ACCEPTANCE TESTS

The backend is not considered complete until it passes the following tests:

1. An administrator can authenticate successfully.
2. An unauthorized user cannot access administrator endpoints.
3. An attendant cannot modify pricing rules.
4. Duplicate vehicle registration is rejected.
5. A vehicle can be checked into a parking facility.
6. The system generates a unique QR ticket.
7. Invalid QR tickets are rejected.
8. A completed ticket cannot be reused.
9. A vehicle cannot have multiple active sessions in the same facility.
10. A full parking facility rejects new entries.
11. Concurrent entry requests cannot exceed facility capacity.
12. Parking charges follow the configured pricing policy.
13. Pricing changes do not modify existing session charges.
14. Insufficient wallet balance prevents payment.
15. Wallet deductions and ledger records remain consistent.
16. Cash payments record the responsible attendant.
17. Duplicate M-Pesa callbacks do not duplicate successful payments.
18. Failed M-Pesa transactions do not complete parking sessions.
19. Successful verified payments permit authorized checkout.
20. Payment records cannot be deleted through ordinary operations.
21. Dashboard revenue matches the underlying successful payment records.
22. Historical parking sessions remain accessible.
23. Database failures do not leave partial financial transactions.

---

## 22. FINAL IMPLEMENTATION PRINCIPLE

The backend must prioritize data integrity, financial accuracy, secure access and reliable parking operations.

Implement each module in manageable phases.

Do not generate an entire backend without validating the individual modules.

The existing MariaDB database is the initial database source of truth. Any necessary structural improvements must be identified, explained, documented and implemented through reviewed migrations.

**End of Backend Technical Specification.**