package com.parking.auth.dto;

import com.parking.user.dto.UserResponse;

public record LoginResponse(
        String token,
        String tokenType,
        long expiresInSeconds,
        UserResponse user) {
}
