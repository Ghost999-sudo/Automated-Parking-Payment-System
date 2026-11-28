package com.parking.payment.dto;

import java.math.BigDecimal;

public record NormalizedCallback(
        String provider,
        String providerEventId,
        String checkoutRequestId,
        String merchantRequestId,
        String resultCode,
        String resultDescription,
        BigDecimal amount,
        String accountReference,
        String receiptNumber) {
}
