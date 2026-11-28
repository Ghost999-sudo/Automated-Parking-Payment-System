package com.parking.report.dto;

import com.parking.payment.entity.PaymentMethod;
import java.math.BigDecimal;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;

public record RevenueReportResponse(
        ZonedDateTime from,
        ZonedDateTime to,
        String groupBy,
        BigDecimal totalRevenue,
        long successfulPayments,
        Map<PaymentMethod, BigDecimal> revenueByPaymentMethod,
        List<RevenueBucket> buckets) {
}
