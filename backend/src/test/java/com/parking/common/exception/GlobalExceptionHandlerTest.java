package com.parking.common.exception;

import static org.assertj.core.api.Assertions.assertThat;

import com.parking.common.response.ErrorResponse;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class GlobalExceptionHandlerTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-11-28T07:30:00Z"), ZoneOffset.UTC);

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler(CLOCK);

    @Test
    void apiExceptionUsesItsOwnStatusAndCode() {
        ApiException exception = new ApiException(
                HttpStatus.CONFLICT, "VEHICLE_ALREADY_EXISTS", "Vehicle already registered");

        ResponseEntity<ErrorResponse> response = handler.handleApiException(exception);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().errorCode()).isEqualTo("VEHICLE_ALREADY_EXISTS");
        assertThat(response.getBody().success()).isFalse();
    }

    @Test
    void unexpectedExceptionIsMaskedAsInternalError() {
        ResponseEntity<ErrorResponse> response = handler.handleUnexpectedException(
                new IllegalStateException("database password=secret"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().message()).isEqualTo("An unexpected error occurred");
        assertThat(response.getBody().message()).doesNotContain("secret");
    }
}
