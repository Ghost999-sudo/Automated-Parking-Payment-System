package com.parking.common.response;

import java.time.Clock;
import java.time.Instant;

public record ApiResponse<T>(boolean success, String message, T data, Instant timestamp) {

    public static <T> ApiResponse<T> success(String message, T data, Clock clock) {
        return new ApiResponse<>(true, message, data, Instant.now(clock));
    }

    public static ApiResponse<Void> success(String message, Clock clock) {
        return new ApiResponse<>(true, message, null, Instant.now(clock));
    }
}
