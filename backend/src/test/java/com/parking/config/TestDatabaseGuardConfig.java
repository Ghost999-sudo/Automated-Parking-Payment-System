package com.parking.config;

import java.util.regex.Pattern;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

/** Fails the test context before Flyway or Hibernate can touch a non-test schema. */
@Configuration
public class TestDatabaseGuardConfig {

    private static final Pattern TEST_DB_NAME =
            Pattern.compile("[/]automated_parking_db_test(?=[?]|$)");

    @Bean
    static BeanPostProcessor testDatabaseGuard(Environment environment) {
        String url = environment.getProperty("spring.datasource.url", "");
        if (!TEST_DB_NAME.matcher(url).find()) {
            throw new IllegalStateException(
                    "Refusing to start tests against non-test database. "
                            + "spring.datasource.url must point to automated_parking_db_test");
        }

        rejectSharedCredential(environment, "DB_USERNAME", "TEST_DB_USERNAME", "username");
        rejectSharedCredential(environment, "DB_PASSWORD", "TEST_DB_PASSWORD", "password");
        return new BeanPostProcessor() {
        };
    }

    private static void rejectSharedCredential(
            Environment environment, String productionKey, String testKey, String label) {
        String productionValue = environment.getProperty(productionKey);
        String testValue = environment.getProperty(testKey);
        if (productionValue != null && !productionValue.isBlank()
                && productionValue.equals(testValue)) {
            throw new IllegalStateException(
                    "Refusing to start tests with the production database " + label);
        }
    }
}
