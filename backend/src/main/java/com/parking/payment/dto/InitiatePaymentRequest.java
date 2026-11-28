package com.parking.payment.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record InitiatePaymentRequest(
        @NotNull Long sessionId,
        @DecimalMin(value = "0.01", inclusive = true) BigDecimal amount,
        String phoneNumber) {
}
