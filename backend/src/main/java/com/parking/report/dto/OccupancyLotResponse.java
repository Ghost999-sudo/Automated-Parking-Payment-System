package com.parking.report.dto;

import com.parking.parkinglot.entity.ParkingLotStatus;

public record OccupancyLotResponse(
        Long lotId,
        String lotName,
        ParkingLotStatus status,
        int totalCapacity,
        long occupiedNow,
        long availableNow,
        long sessionsInPeriod,
        long completedInPeriod) {
}
