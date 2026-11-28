package com.parking.pricing.dto;

import com.parking.pricing.entity.PricingRuleStatus;
import com.parking.vehicle.entity.VehicleType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;

public record UpdatePricingRuleRequest(
        @NotNull Long lotId,
        @NotNull VehicleType vehicleType,
        @NotNull @DecimalMin(value = "0.01") @Digits(integer = 10, fraction = 2) BigDecimal hourlyRate,
        @NotNull @Min(0) Integer gracePeriodMinutes,
        @NotNull @Min(1) Integer billingIncrementMinutes,
        @NotNull Instant effectiveFrom,
        Instant effectiveUntil,
        @NotNull PricingRuleStatus status) {
}
