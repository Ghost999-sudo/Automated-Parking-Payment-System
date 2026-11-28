package com.parking.parkinglot.dto;

import com.parking.parkinglot.entity.ParkingLotStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateParkingLotRequest(
        @NotBlank @Size(max = 150) String lotName,
        @NotBlank @Size(max = 255) String location,
        @NotNull @Min(1) Integer totalCapacity,
        @NotNull ParkingLotStatus status) {
}
