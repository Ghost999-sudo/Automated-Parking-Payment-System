package com.parking.user.dto;

import com.parking.user.entity.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateUserRequest(
        @NotBlank String fullName,
        @NotBlank @Email String email,
        @Size(max = 20) String phone,
        @NotNull UserRole role) {
}
