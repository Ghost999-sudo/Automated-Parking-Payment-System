# Setup and Execution

## Prerequisites

- Java 26
- Maven 3.9.16 or the included wrapper
- XAMPP with MariaDB 10.4.32 running on port 3306
- Existing database `automated_parking_db`

## First-time configuration

1. From `backend/`, copy `.env.example` to `.env`.
2. Set `DB_USERNAME` and `DB_PASSWORD`.
3. Set a strong `JWT_SECRET` of at least 32 characters.
4. To create the first administrator, set `BOOTSTRAP_ADMIN_ENABLED=true` plus the three `BOOTSTRAP_ADMIN_*` values. Disable bootstrap after the first successful startup.
5. Export those variables in the shell or IDE run configuration.

## Running the application

```powershell
mvn spring-boot:run
```

On first startup, Flyway baselines the existing schema at version `1` by creating `flyway_schema_history`. It does not alter or recreate the twelve existing tables.

Verify:

- `http://localhost:8080/swagger-ui.html`
- `http://localhost:8080/v3/api-docs`

## Database safety

- `spring.jpa.hibernate.ddl-auto=validate`
- No destructive Flyway migrations
- No automatic deletion of tables, historical records or financial records
- Only reviewed `V2__` migrations may be added later

## Maven wrapper

The wrapper uses Maven 3.10.2. The documented local Maven version is 3.9.16. Use either consistently.
