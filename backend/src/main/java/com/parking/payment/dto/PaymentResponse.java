package com.parking.payment.dto;

import com.parking.payment.entity.Payment;
import com.parking.payment.entity.PaymentMethod;
import com.parking.payment.entity.PaymentStatus;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record PaymentResponse(
        Long paymentId,
        Long sessionId,
        Long initiatedBy,
        BigDecimal amount,
        String currency,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        String providerReference,
        String receiptNumber,
        ZonedDateTime paidAt,
        ZonedDateTime createdAt,
        ZonedDateTime updatedAt) {

    public static PaymentResponse from(Payment payment, Clock clock, ZoneId displayTimeZone) {
        String providerReceipt = payment.getProviderReceipt();
        String receipt = providerReceipt != null && !providerReceipt.isBlank()
                ? providerReceipt.trim()
                : "RCP-" + payment.getPaymentId();
        return new PaymentResponse(
                payment.getPaymentId(),
                payment.getSessionId(),
                payment.getInitiatedBy(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getPaymentMethod(),
                payment.getPaymentStatus(),
                payment.getProviderReference(),
                receipt,
                payment.getPaidAt() == null ? null : payment.getPaidAt().atZone(displayTimeZone),
                payment.getCreatedAt() == null ? null : payment.getCreatedAt().atZone(displayTimeZone),
                payment.getUpdatedAt() == null ? null : payment.getUpdatedAt().atZone(displayTimeZone));
    }
}
