package com.parking.report.dto;

import java.math.BigDecimal;
import java.time.ZonedDateTime;

public record OutstandingPaymentResponse(
        Long sessionId,
        String plateNumber,
        Long lotId,
        String lotName,
        BigDecimal quotedFee,
        BigDecimal paidAmount,
        BigDecimal outstandingAmount,
        ZonedDateTime entryTime) {
}
