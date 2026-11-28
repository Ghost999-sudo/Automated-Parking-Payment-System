package com.parking.vehicle.dto;

import com.parking.vehicle.entity.Vehicle;
import com.parking.vehicle.entity.VehicleType;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record VehicleResponse(
        Long vehicleId,
        Long ownerId,
        String plateNumber,
        VehicleType vehicleType,
        String make,
        String model,
        ZonedDateTime createdAt,
        ZonedDateTime updatedAt) {

    public static VehicleResponse from(Vehicle vehicle, ZoneId displayTimeZone) {
        return new VehicleResponse(
                vehicle.getVehicleId(),
                vehicle.getOwnerId(),
                vehicle.getPlateNumber(),
                vehicle.getVehicleType(),
                vehicle.getMake(),
                vehicle.getModel(),
                vehicle.getCreatedAt() == null ? null : vehicle.getCreatedAt().atZone(displayTimeZone),
                vehicle.getUpdatedAt() == null ? null : vehicle.getUpdatedAt().atZone(displayTimeZone));
    }
}
