package com.parking.ticket.dto;

import com.parking.session.entity.ParkingSessionStatus;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record TicketValidationResponse(
        boolean valid,
        Long sessionId,
        ParkingSessionStatus sessionStatus,
        String plateNumber,
        String lotName,
        ZonedDateTime entryTime) {

    public static TicketValidationResponse of(
            Long sessionId,
            ParkingSessionStatus sessionStatus,
            String plateNumber,
            String lotName,
            java.time.Instant entryTime,
            ZoneId displayTimeZone) {
        return new TicketValidationResponse(
                true,
                sessionId,
                sessionStatus,
                plateNumber,
                lotName,
                entryTime.atZone(displayTimeZone));
    }
}
