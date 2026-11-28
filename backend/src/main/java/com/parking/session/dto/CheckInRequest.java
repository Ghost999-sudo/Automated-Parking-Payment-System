package com.parking.session.dto;

import jakarta.validation.constraints.NotNull;

public record CheckInRequest(
        @NotNull Long vehicleId,
        @NotNull Long lotId) {
}
