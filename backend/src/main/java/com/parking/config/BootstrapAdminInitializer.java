package com.parking.config;

import com.parking.audit.service.AuditService;
import com.parking.user.entity.User;
import com.parking.user.entity.UserRole;
import com.parking.user.entity.UserStatus;
import com.parking.user.repository.UserRepository;
import java.util.Locale;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "parking.bootstrap-admin", name = "enabled", havingValue = "true")
public class BootstrapAdminInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    @Value("${parking.bootstrap-admin.full-name:}")
    private String fullName;

    @Value("${parking.bootstrap-admin.email:}")
    private String email;

    @Value("${parking.bootstrap-admin.password:}")
    private String password;

    public BootstrapAdminInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuditService auditService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0) {
            return;
        }

        String name = requireValue(fullName, "BOOTSTRAP_ADMIN_FULL_NAME");
        String normalizedEmail = requireValue(email, "BOOTSTRAP_ADMIN_EMAIL")
                .trim()
                .toLowerCase(Locale.ROOT);
        String rawPassword = requireValue(password, "BOOTSTRAP_ADMIN_PASSWORD");
        if (rawPassword.length() < 8) {
            throw new IllegalStateException("BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters");
        }

        User admin = userRepository.saveAndFlush(new User(
                name,
                normalizedEmail,
                null,
                passwordEncoder.encode(rawPassword),
                UserRole.ADMIN,
                UserStatus.ACTIVE));

        auditService.record(
                admin.getUserId(),
                "BOOTSTRAP_ADMIN_CREATED",
                "USER",
                admin.getUserId(),
                Map.of("email", normalizedEmail),
                "system");
    }

    private static String requireValue(String value, String variableName) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(variableName + " is required when bootstrap admin is enabled");
        }
        return value;
    }
}
