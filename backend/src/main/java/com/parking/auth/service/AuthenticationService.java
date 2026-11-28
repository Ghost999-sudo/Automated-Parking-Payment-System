package com.parking.auth.service;

import com.parking.audit.service.AuditService;
import com.parking.auth.dto.LoginRequest;
import com.parking.auth.dto.LoginResponse;
import com.parking.auth.security.JwtTokenService;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.user.dto.UserResponse;
import com.parking.user.entity.User;
import com.parking.user.repository.UserRepository;
import java.util.Locale;
import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthenticationService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenService jwtTokenService;
    private final AuditService auditService;
    private final LoginAttemptLimiter loginAttemptLimiter;

    private final java.time.ZoneId displayTimeZone;

    public AuthenticationService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenService jwtTokenService,
            AuditService auditService,
            LoginAttemptLimiter loginAttemptLimiter,
            @Qualifier("displayTimeZone") java.time.ZoneId displayTimeZone) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenService = jwtTokenService;
        this.auditService = auditService;
        this.loginAttemptLimiter = loginAttemptLimiter;
        this.displayTimeZone = displayTimeZone;
    }

    public LoginResponse login(LoginRequest request, String ipAddress) {
        String email = normalizeEmail(request.email());
        loginAttemptLimiter.ensureAllowed(email, ipAddress);
        User user = userRepository.findByEmail(email).orElseThrow(() -> {
            recordLoginFailure(email, null, "INVALID_CREDENTIALS", ipAddress);
            return invalidCredentials();
        });

        if (!user.isActive()) {
            recordLoginFailure(email, user.getUserId(), "USER_INACTIVE", ipAddress);
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.USER_INACTIVE.code(),
                    "This account is inactive");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            recordLoginFailure(email, user.getUserId(), "INVALID_CREDENTIALS", ipAddress);
            throw invalidCredentials();
        }

        loginAttemptLimiter.clear(email, ipAddress);
        String token = jwtTokenService.generateToken(user);
        auditService.record(
                user.getUserId(),
                "LOGIN",
                "USER",
                user.getUserId(),
                Map.of("result", "SUCCESS"),
                ipAddress);

        return new LoginResponse(
                token,
                "Bearer",
                jwtTokenService.accessTokenExpirySeconds(),
                UserResponse.from(user, displayTimeZone));
    }

    @Transactional(readOnly = true)
    public UserResponse currentUser(AuthenticatedUser principal) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        ErrorCode.INVALID_CREDENTIALS.code(),
                        "The authenticated account no longer exists"));

        if (!user.isActive()) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.USER_INACTIVE.code(),
                    "This account is inactive");
        }

        return UserResponse.from(user, displayTimeZone);
    }

    private void recordLoginFailure(String email, Long userId, String reason, String ipAddress) {
        loginAttemptLimiter.recordFailure(email, ipAddress);
        auditService.record(
                userId,
                "LOGIN_FAILED",
                "USER",
                userId,
                Map.of("email", email, "result", "FAILURE", "reason", reason),
                ipAddress);
    }

    private static ApiException invalidCredentials() {
        return new ApiException(
                HttpStatus.UNAUTHORIZED,
                ErrorCode.INVALID_CREDENTIALS.code(),
                "Invalid email or password");
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
