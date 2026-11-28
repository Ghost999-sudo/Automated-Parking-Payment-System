package com.parking.ticket.dto;

import com.parking.ticket.entity.TicketEventType;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record TicketResponse(
        Long sessionId,
        String token,
        String qrCodeDataUri,
        TicketEventType eventType,
        ZonedDateTime issuedAt) {

    public static TicketResponse of(
            Long sessionId,
            String token,
            String qrCodeDataUri,
            TicketEventType eventType,
            java.time.Instant issuedAt,
            ZoneId displayTimeZone) {
        return new TicketResponse(
                sessionId, token, qrCodeDataUri, eventType, issuedAt.atZone(displayTimeZone));
    }
}
