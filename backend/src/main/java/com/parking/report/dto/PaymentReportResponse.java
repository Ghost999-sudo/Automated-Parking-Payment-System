package com.parking.report.dto;

import com.parking.payment.dto.PaymentResponse;
import java.math.BigDecimal;
import java.util.List;

public record PaymentReportResponse(
        long totalAttempts,
        BigDecimal successfulAmount,
        List<PaymentResponse> payments,
        List<OutstandingPaymentResponse> outstanding) {
}
