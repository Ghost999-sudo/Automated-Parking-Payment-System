package com.parking.parkinglot.dto;

import com.parking.parkinglot.entity.ParkingLotStatus;

public record OccupancyResponse(
        Long lotId,
        String lotName,
        ParkingLotStatus status,
        int totalCapacity,
        long occupiedSpaces,
        long availableSpaces) {
}
