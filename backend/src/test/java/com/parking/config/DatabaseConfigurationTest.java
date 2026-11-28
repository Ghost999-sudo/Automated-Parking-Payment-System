package com.parking.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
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
    void flywayBaselinesTheExistingSchemaAtVersionOne() {
        Integer baselineVersion = jdbcTemplate.queryForObject(
                "SELECT version FROM flyway_schema_history WHERE success = 1 ORDER BY installed_rank DESC LIMIT 1",
                Integer.class);

        assertThat(baselineVersion).isEqualTo(1);
    }

    @Test
    void hibernateSchemaValidationIsEnabled() {
        assertThat(ddlAuto).isEqualTo("validate");
    }
}
