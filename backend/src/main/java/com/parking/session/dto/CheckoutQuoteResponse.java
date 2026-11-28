package com.parking.session.dto;

import com.parking.session.entity.ParkingSessionStatus;
import java.math.BigDecimal;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record CheckoutQuoteResponse(
        Long sessionId,
        ZonedDateTime quotedAt,
        ZonedDateTime entryTime,
        long totalMinutes,
        long gracePeriodMinutes,
        long billableMinutes,
        long billingIncrementMinutes,
        long billableUnits,
        BigDecimal hourlyRate,
        BigDecimal quotedFee,
        String currency,
        ParkingSessionStatus sessionStatus) {

    public static CheckoutQuoteResponse of(
            Long sessionId,
            java.time.Instant quotedAt,
            java.time.Instant entryTime,
            long totalMinutes,
            long gracePeriodMinutes,
            long billableMinutes,
            long billingIncrementMinutes,
            long billableUnits,
            BigDecimal hourlyRate,
            BigDecimal quotedFee,
            String currency,
            ParkingSessionStatus sessionStatus,
            ZoneId displayTimeZone) {
        return new CheckoutQuoteResponse(
                sessionId,
                quotedAt.atZone(displayTimeZone),
                entryTime.atZone(displayTimeZone),
                totalMinutes,
                gracePeriodMinutes,
                billableMinutes,
                billingIncrementMinutes,
                billableUnits,
                hourlyRate,
                quotedFee,
                currency,
                sessionStatus);
    }
}
