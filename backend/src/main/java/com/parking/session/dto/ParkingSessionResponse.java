package com.parking.session.dto;

import com.parking.session.entity.ParkingSession;
import com.parking.session.entity.ParkingSessionStatus;
import java.math.BigDecimal;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record ParkingSessionResponse(
        Long sessionId,
        Long vehicleId,
        String plateNumber,
        Long lotId,
        String lotName,
        Long attendantId,
        Long pricingRuleId,
        BigDecimal hourlyRateSnapshot,
        Integer gracePeriodSnapshot,
        Integer billingIncrementSnapshot,
        BigDecimal calculatedFee,
        String currency,
        ParkingSessionStatus status,
        ZonedDateTime entryTime,
        ZonedDateTime exitTime,
        ZonedDateTime createdAt,
        ZonedDateTime updatedAt) {

    public static ParkingSessionResponse from(
            ParkingSession session, String plateNumber, String lotName, ZoneId displayTimeZone) {
        return new ParkingSessionResponse(
                session.getSessionId(),
                session.getVehicleId(),
                plateNumber,
                session.getLotId(),
                lotName,
                session.getAttendantId(),
                session.getPricingRuleId(),
                session.getHourlyRateSnapshot(),
                session.getGracePeriodSnapshot(),
                session.getBillingIncrementSnapshot(),
                session.getCalculatedFee(),
                session.getCurrency(),
                session.getStatus(),
                session.getEntryTime().atZone(displayTimeZone),
                session.getExitTime() == null ? null : session.getExitTime().atZone(displayTimeZone),
                session.getCreatedAt() == null ? null : session.getCreatedAt().atZone(displayTimeZone),
                session.getUpdatedAt() == null ? null : session.getUpdatedAt().atZone(displayTimeZone));
    }
}
