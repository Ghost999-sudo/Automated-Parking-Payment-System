package com.parking.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;

public record ErrorResponse(
        boolean success,
        String message,
        String errorCode,
        @JsonInclude(JsonInclude.Include.NON_EMPTY) Map<String, String> errors,
        Instant timestamp) {

    public static ErrorResponse of(String message, String errorCode, Clock clock) {
        return new ErrorResponse(false, message, errorCode, Map.of(), Instant.now(clock));
    }

    public static ErrorResponse of(String message, String errorCode, Map<String, String> errors, Clock clock) {
        return new ErrorResponse(false, message, errorCode, Map.copyOf(errors), Instant.now(clock));
    }
}
