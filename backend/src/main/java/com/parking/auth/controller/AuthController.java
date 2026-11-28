package com.parking.auth.controller;

import com.parking.auth.dto.LoginRequest;
import com.parking.auth.dto.LoginResponse;
import com.parking.auth.service.AuthenticationService;
import com.parking.auth.service.AuthenticatedUser;
import com.parking.common.response.ApiResponse;
import com.parking.common.constants.ApiPaths;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.user.dto.UserResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.time.Clock;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.BASE + "/auth")
public class AuthController {

    private final AuthenticationService authenticationService;
    private final Clock clock;

    public AuthController(AuthenticationService authenticationService, Clock clock) {
        this.authenticationService = authenticationService;
        this.clock = clock;
    }

    @Operation(
            summary = "Authenticate",
            description = "Public endpoint. Any active user may log in and receives a JWT plus user profile.")
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        LoginResponse response = authenticationService.login(
                request, httpRequest.getRemoteAddr());
        return ResponseEntity.ok(ApiResponse.success("Login successful", response, clock));
    }

    @Operation(
            summary = "Log out",
            description = "Authenticated user, any role. Discards the token client-side; no server-side revocation.")
    @SecurityRequirement(name = "bearerAuth")
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout() {
        SecurityContextHolder.clearContext();
        return ResponseEntity.ok(ApiResponse.success("Logged out successfully", clock));
    }

    @Operation(
            summary = "Current user",
            description = "Authenticated user, any role. Returns the current database-backed user profile.")
    @SecurityRequirement(name = "bearerAuth")
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> me() {
        return ResponseEntity.ok(ApiResponse.success(
                "Authenticated user retrieved",
                authenticationService.currentUser(currentPrincipal()),
                clock));
    }

    private static AuthenticatedUser currentPrincipal() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !(authentication.getPrincipal() instanceof AuthenticatedUser principal)) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.UNAUTHORIZED.code(),
                    "Authentication is required");
        }
        return principal;
    }
}
