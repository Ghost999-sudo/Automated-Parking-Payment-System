package com.parking.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class DatabaseConfigurationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Value("${spring.jpa.hibernate.ddl-auto}")
    private String ddlAuto;

    @Test
    void jdbcSessionUsesUtc() {
        String sessionTimeZone = jdbcTemplate.queryForObject("SELECT @@session.time_zone", String.class);

        assertThat(sessionTimeZone).isEqualTo("+00:00");
    }

    @Test
    void flywayHistoryStartsAtBaselineOneWithoutGaps() {
        List<Integer> versions = jdbcTemplate.queryForList(
                "SELECT version FROM flyway_schema_history WHERE success = 1 ORDER BY version",
                Integer.class);

        assertThat(versions).startsWith(1, 2);
        for (int version = 1; version <= versions.get(versions.size() - 1); version++) {
            assertThat(versions).contains(version);
        }
    }

    @Test
    void walletDepositMigrationIsApplied() {
        Integer depositMigration = jdbcTemplate.queryForObject(
                "SELECT version FROM flyway_schema_history WHERE version = 2 AND success = 1",
                Integer.class);

        assertThat(depositMigration).isEqualTo(2);
    }

    @Test
    void testDatabaseGuardRejectsProductionUrl() {
        MockEnvironment environment = new MockEnvironment()
                .withProperty("spring.datasource.url",
                        "jdbc:mariadb://localhost:3306/automated_parking_db");

        assertThatThrownBy(() -> TestDatabaseGuardConfig.testDatabaseGuard(environment))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("non-test database");
    }

    @Test
    void testDatabaseGuardRejectsSharedCredentials() {
        MockEnvironment environment = new MockEnvironment()
                .withProperty("spring.datasource.url",
                        "jdbc:mariadb://localhost:3306/automated_parking_db_test")
                .withProperty("DB_USERNAME", "parking")
                .withProperty("TEST_DB_USERNAME", "parking");

        assertThatThrownBy(() -> TestDatabaseGuardConfig.testDatabaseGuard(environment))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("production database username");
    }

    @Test
    void hibernateSchemaValidationIsEnabled() {
        assertThat(ddlAuto).isEqualTo("validate");
    }

    @Test
    void schemaHasNoIndividuallyNumberedParkingSlots() {
        Integer slotTables = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.TABLES "
                        + "WHERE TABLE_SCHEMA = DATABASE() "
                        + "AND TABLE_NAME IN ('parking_slots', 'parking_slot')",
                Integer.class);
        Integer slotColumns = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.COLUMNS "
                        + "WHERE TABLE_SCHEMA = DATABASE() "
                        + "AND COLUMN_NAME IN ('slot_number', 'slotNumber', 'space_number')",
                Integer.class);

        assertThat(slotTables).isZero();
        assertThat(slotColumns).isZero();
    }

    @Test
    void activeVehicleColumnIsStoredGenerated() {
        Integer generatedColumns = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.COLUMNS "
                        + "WHERE TABLE_SCHEMA = DATABASE() "
                        + "AND TABLE_NAME = 'parking_sessions' "
                        + "AND COLUMN_NAME = 'active_vehicle_id' "
                        + "AND EXTRA LIKE '%GENERATED%'",
                Integer.class);

        assertThat(generatedColumns).isEqualTo(1);
    }

    @Test
    void criticalFinancialUniquenessConstraintsExist() {
        List<String> uniqueIndexes = jdbcTemplate.queryForList(
                "SELECT INDEX_NAME FROM information_schema.STATISTICS "
                        + "WHERE TABLE_SCHEMA = DATABASE() AND NON_UNIQUE = 0 "
                        + "AND TABLE_NAME IN "
                        + "('payments', 'payment_callbacks', 'ticket_events', 'wallet_transactions')",
                String.class);

        assertThat(uniqueIndexes).contains(
                "idempotency_key",
                "provider_reference",
                "uq_provider_event",
                "token_hash",
                "reference_code",
                "uq_wallet_payment");
    }
}
