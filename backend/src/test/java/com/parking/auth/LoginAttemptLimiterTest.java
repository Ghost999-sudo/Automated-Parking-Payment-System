package com.parking.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.parking.auth.service.LoginAttemptLimiter;
import com.parking.common.exception.ApiException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class LoginAttemptLimiterTest {

    private final MutableClock clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
    private final LoginAttemptLimiter limiter = new LoginAttemptLimiter(clock, 5, Duration.ofMinutes(15));

    @Test
    void allowsFiveFailuresThenReturnsTooManyRequests() {
        for (int attempt = 1; attempt <= 5; attempt++) {
            assertThatCode(() -> {
                limiter.ensureAllowed("owner@test.local", "127.0.0.1");
                limiter.recordFailure("owner@test.local", "127.0.0.1");
            }).doesNotThrowAnyException();
        }

        assertThatThrownBy(() -> limiter.ensureAllowed("owner@test.local", "127.0.0.1"))
                .isInstanceOf(ApiException.class)
                .satisfies(exception -> {
                    ApiException apiException = (ApiException) exception;
                    assertThat(apiException.status().value()).isEqualTo(429);
                    assertThat(apiException.errorCode()).isEqualTo("LOGIN_RATE_LIMITED");
                });
    }

    @Test
    void windowExpiryAndSuccessfulLoginClearTheBucket() {
        for (int attempt = 1; attempt <= 5; attempt++) {
            limiter.recordFailure("owner@test.local", "127.0.0.1");
        }
        clock.advance(Duration.ofMinutes(16));
        assertThatCode(() -> limiter.ensureAllowed("owner@test.local", "127.0.0.1"))
                .doesNotThrowAnyException();

        limiter.recordFailure("owner@test.local", "127.0.0.1");
        limiter.clear("owner@test.local", "127.0.0.1");
        for (int attempt = 1; attempt <= 5; attempt++) {
            assertThatCode(() -> {
                limiter.ensureAllowed("owner@test.local", "127.0.0.1");
                limiter.recordFailure("owner@test.local", "127.0.0.1");
            }).doesNotThrowAnyException();
        }
    }

    private static final class MutableClock extends Clock {
        private Instant instant;

        private MutableClock(Instant instant) {
            this.instant = instant;
        }

        private void advance(Duration duration) {
            instant = instant.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return instant;
        }
    }
}
