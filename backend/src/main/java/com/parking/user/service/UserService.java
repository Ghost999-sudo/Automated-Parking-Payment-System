package com.parking.user.service;

import com.parking.audit.service.AuditService;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.common.persistence.EntityRefresher;
import com.parking.user.dto.CreateUserRequest;
import com.parking.user.dto.UpdateUserRequest;
import com.parking.user.dto.UserResponse;
import com.parking.user.dto.UserStatusRequest;
import com.parking.user.entity.User;
import com.parking.user.entity.UserStatus;
import com.parking.user.repository.UserRepository;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final ZoneId displayTimeZone;
    private final EntityRefresher entityRefresher;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuditService auditService,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone,
            EntityRefresher entityRefresher) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
        this.displayTimeZone = displayTimeZone;
        this.entityRefresher = entityRefresher;
    }

    public List<UserResponse> findAll() {
        return userRepository.findAll(Sort.by("userId")).stream()
                .map(this::toResponse)
                .toList();
    }

    public UserResponse findById(Long userId) {
        return toResponse(requireUser(userId));
    }

    @Transactional
    public UserResponse create(CreateUserRequest request, Long actorId, String ipAddress) {
        String email = normalizeEmail(request.email());
        ensureEmailIsAvailable(email, null);

        User user = new User(
                request.fullName().trim(),
                email,
                trimToNull(request.phone()),
                passwordEncoder.encode(request.password()),
                request.role(),
                UserStatus.ACTIVE);

        User saved;
        try {
            saved = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            throw duplicateEmail();
        }
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "USER_CREATED",
                "USER",
                saved.getUserId(),
                Map.of("email", email, "role", saved.getRole().name()),
                ipAddress);
        return toResponse(saved);
    }

    @Transactional
    public UserResponse update(Long userId, UpdateUserRequest request, Long actorId, String ipAddress) {
        User user = requireUser(userId);
        String email = normalizeEmail(request.email());
        ensureEmailIsAvailable(email, userId);

        user.updateProfile(
                request.fullName().trim(),
                email,
                trimToNull(request.phone()),
                request.role());

        User saved = userRepository.saveAndFlush(user);
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "USER_UPDATED",
                "USER",
                saved.getUserId(),
                Map.of("email", email, "role", saved.getRole().name()),
                ipAddress);
        return toResponse(saved);
    }

    @Transactional
    public UserResponse changeStatus(Long userId, UserStatusRequest request, Long actorId, String ipAddress) {
        User user = requireUser(userId);
        user.setStatus(request.status());

        User saved = userRepository.saveAndFlush(user);
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "USER_STATUS_CHANGED",
                "USER",
                saved.getUserId(),
                Map.of("status", saved.getStatus().name()),
                ipAddress);
        return toResponse(saved);
    }

    private User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.USER_NOT_FOUND.code(),
                        "User not found"));
    }

    private void ensureEmailIsAvailable(String email, Long userId) {
        boolean exists = userId == null
                ? userRepository.existsByEmail(email)
                : userRepository.existsByEmailAndUserIdNot(email, userId);
        if (exists) {
            throw duplicateEmail();
        }
    }

    private static ApiException duplicateEmail() {
        return new ApiException(
                HttpStatus.CONFLICT,
                ErrorCode.EMAIL_ALREADY_EXISTS.code(),
                "A user with this email address already exists");
    }

    private UserResponse toResponse(User user) {
        return UserResponse.from(user, displayTimeZone);
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
