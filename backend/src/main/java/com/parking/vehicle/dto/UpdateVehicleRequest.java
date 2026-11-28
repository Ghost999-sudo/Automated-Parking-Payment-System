package com.parking.vehicle.dto;

import com.parking.vehicle.entity.VehicleType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateVehicleRequest(
        @NotBlank @Size(max = 20) String plateNumber,
        @NotNull VehicleType vehicleType,
        @Size(max = 100) String make,
        @Size(max = 100) String model,
        Long ownerId) {
}
