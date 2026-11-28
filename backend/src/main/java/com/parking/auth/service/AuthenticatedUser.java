package com.parking.auth.service;

import com.parking.user.entity.UserRole;

public record AuthenticatedUser(Long userId, String email, UserRole role) {
}
