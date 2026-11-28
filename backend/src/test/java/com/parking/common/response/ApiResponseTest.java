package com.parking.common.response;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

class ApiResponseTest {

    private static final Instant FIXED_TIME = Instant.parse("2026-11-28T07:30:00Z");
    private static final Clock CLOCK = Clock.fixed(FIXED_TIME, ZoneOffset.UTC);

    @Test
    void successResponseCarriesDataAndTimestamp() {
        ApiResponse<String> response = ApiResponse.success("Vehicle registered", "KDA123A", CLOCK);

        assertThat(response.success()).isTrue();
        assertThat(response.message()).isEqualTo("Vehicle registered");
        assertThat(response.data()).isEqualTo("KDA123A");
        assertThat(response.timestamp()).isEqualTo(FIXED_TIME);
    }

    @Test
    void errorResponseOmitsEmptyErrorsFromJson() throws Exception {
        ErrorResponse response = ErrorResponse.of("Vehicle already registered", "VEHICLE_ALREADY_EXISTS", CLOCK);

        String json = new ObjectMapper().writeValueAsString(response);

        assertThat(json).contains("\"success\":false");
        assertThat(json).contains("\"errorCode\":\"VEHICLE_ALREADY_EXISTS\"");
        assertThat(json).doesNotContain("\"errors\"");
    }

    @Test
    void errorResponseIncludesFieldErrors() {
        ErrorResponse response = ErrorResponse.of(
                "Request validation failed", "VALIDATION_FAILED", Map.of("plateNumber", "must not be blank"), CLOCK);

        assertThat(response.errors()).containsEntry("plateNumber", "must not be blank");
    }
}
