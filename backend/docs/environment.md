# Environment Configuration

Copy `.env.example` to `.env` and fill in the values. The filled `.env` file is ignored by Git.

## Variables

| Variable | Required | Purpose |
|---|---:|---|
| `SERVER_PORT` | No | HTTP port; defaults to `8080` |
| `DISPLAY_TIME_ZONE` | No | Display zone; defaults to `Africa/Nairobi` |
| `CORS_ALLOWED_ORIGINS` | No | Comma-separated origins; defaults to `http://localhost:5173` |
| `DB_URL` | No | JDBC URL; defaults to the local `automated_parking_db` with UTC session |
| `DB_USERNAME` | Yes | MariaDB username for the application |
| `DB_PASSWORD` | Yes | MariaDB password for the application |
| `JWT_SECRET` | Yes | HMAC secret for JWT signing |
| `JWT_ISSUER` | No | JWT issuer claim |
| `JWT_ACCESS_TOKEN_EXPIRY` | No | Access token lifetime; defaults to `15m` |
| `BOOTSTRAP_ADMIN_ENABLED` | No | Set `true` to create the first administrator when the `users` table is empty |
| `BOOTSTRAP_ADMIN_FULL_NAME` | When bootstrap is enabled | Initial administrator display name |
| `BOOTSTRAP_ADMIN_EMAIL` | When bootstrap is enabled | Initial administrator email |
| `BOOTSTRAP_ADMIN_PASSWORD` | When bootstrap is enabled | Initial administrator password; at least 8 characters |
| `TEST_DB_URL` | No | JDBC URL for the isolated test schema |
| `TEST_DB_USERNAME` | Yes for tests | Dedicated MariaDB test user, not `root` |
| `TEST_DB_PASSWORD` | Yes for tests | Password for the dedicated test user |
| `TEST_JWT_SECRET` | Yes for tests | JWT secret used only by tests |
| `MPESA_CONSUMER_KEY` | Phase 6 | Daraja consumer key |
| `MPESA_CONSUMER_SECRET` | Phase 6 | Daraja consumer secret |
| `MPESA_SHORTCODE` | Phase 6 | Daraja shortcode |
| `MPESA_PASSKEY` | Phase 6 | Daraja passkey |
| `MPESA_CALLBACK_URL` | Phase 6 | Public callback URL |

Generate `JWT_SECRET` with a secure random source and keep it at least 32 characters long.

Spring Boot does not automatically load `.env` files. Export the variables in your shell or configure your IDE run profile to load them.
