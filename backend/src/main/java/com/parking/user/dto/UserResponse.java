package com.parking.user.dto;

import com.parking.user.entity.User;
import com.parking.user.entity.UserRole;
import com.parking.user.entity.UserStatus;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record UserResponse(
        Long userId,
        String fullName,
        String email,
        String phone,
        UserRole role,
        UserStatus status,
        ZonedDateTime createdAt,
        ZonedDateTime updatedAt) {

    public static UserResponse from(User user, ZoneId displayTimeZone) {
        return new UserResponse(
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getStatus(),
                user.getCreatedAt() == null ? null : user.getCreatedAt().atZone(displayTimeZone),
                user.getUpdatedAt() == null ? null : user.getUpdatedAt().atZone(displayTimeZone));
    }
}
