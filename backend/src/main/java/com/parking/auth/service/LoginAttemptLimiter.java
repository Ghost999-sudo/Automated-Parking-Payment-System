package com.parking.auth.service;

import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** In-memory per-email-and-IP failed-login limiter. A successful login clears the bucket. */
@Component
public class LoginAttemptLimiter {

    private final Clock clock;
    private final int maxFailures;
    private final Duration window;
    private final ConcurrentMap<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    public LoginAttemptLimiter(
            Clock clock,
            @Value("${parking.security.login-failure-limit:5}") int maxFailures,
            @Value("${parking.security.login-window:15m}") Duration window) {
        this.clock = clock;
        this.maxFailures = maxFailures;
        this.window = window;
    }

    public void ensureAllowed(String email, String ipAddress) {
        Deque<Instant> attempts = failures.get(key(email, ipAddress));
        if (attempts != null && recentFailures(attempts).size() >= maxFailures) {
            throw new ApiException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    ErrorCode.LOGIN_RATE_LIMITED.code(),
                    "Too many failed login attempts; try again later");
        }
    }

    public void recordFailure(String email, String ipAddress) {
        failures.computeIfAbsent(key(email, ipAddress), ignored -> new ArrayDeque<>())
                .addLast(clock.instant());
    }

    public void clear(String email, String ipAddress) {
        failures.remove(key(email, ipAddress));
    }

    private java.util.List<Instant> recentFailures(Deque<Instant> attempts) {
        Instant cutoff = clock.instant().minus(window);
        synchronized (attempts) {
            while (!attempts.isEmpty() && attempts.peekFirst().isBefore(cutoff)) {
                attempts.removeFirst();
            }
            return java.util.List.copyOf(attempts);
        }
    }

    private static String key(String email, String ipAddress) {
        return normalize(email) + "|" + (ipAddress == null ? "" : ipAddress);
    }

    private static String normalize(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
