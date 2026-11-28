package com.parking.report.dto;

import com.parking.payment.dto.PaymentResponse;
import com.parking.payment.entity.PaymentMethod;
import com.parking.session.dto.ParkingSessionResponse;
import java.math.BigDecimal;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;

public record DashboardSummaryResponse(
        long totalVehicles,
        long totalCapacity,
        long occupiedSpaces,
        long availableSpaces,
        long activeSessions,
        long completedSessions,
        BigDecimal dailyRevenue,
        BigDecimal weeklyRevenue,
        BigDecimal monthlyRevenue,
        Map<PaymentMethod, BigDecimal> revenueByPaymentMethod,
        List<PaymentResponse> recentTransactions,
        List<ParkingSessionResponse> recentActivity,
        ZonedDateTime generatedAt) {
}
