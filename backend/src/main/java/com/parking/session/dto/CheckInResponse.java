package com.parking.session.dto;

public record CheckInResponse(
        ParkingSessionResponse session,
        String ticketToken,
        String qrCodeDataUri) {
}
