package com.parking.parkinglot.dto;

import com.parking.parkinglot.entity.ParkingLot;
import com.parking.parkinglot.entity.ParkingLotStatus;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record ParkingLotResponse(
        Long lotId,
        String lotName,
        String location,
        Integer totalCapacity,
        ParkingLotStatus status,
        ZonedDateTime createdAt,
        ZonedDateTime updatedAt) {

    public static ParkingLotResponse from(ParkingLot lot, ZoneId displayTimeZone) {
        return new ParkingLotResponse(
                lot.getLotId(),
                lot.getLotName(),
                lot.getLocation(),
                lot.getTotalCapacity(),
                lot.getStatus(),
                lot.getCreatedAt() == null ? null : lot.getCreatedAt().atZone(displayTimeZone),
                lot.getUpdatedAt() == null ? null : lot.getUpdatedAt().atZone(displayTimeZone));
    }
}
