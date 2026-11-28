package com.parking.pricing.dto;

import com.parking.pricing.entity.PricingRule;
import com.parking.pricing.entity.PricingRuleStatus;
import com.parking.vehicle.entity.VehicleType;
import java.math.BigDecimal;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record PricingRuleResponse(
        Long pricingRuleId,
        Long lotId,
        VehicleType vehicleType,
        BigDecimal hourlyRate,
        Integer gracePeriodMinutes,
        Integer billingIncrementMinutes,
        ZonedDateTime effectiveFrom,
        ZonedDateTime effectiveUntil,
        PricingRuleStatus status,
        ZonedDateTime createdAt,
        ZonedDateTime updatedAt) {

    public static PricingRuleResponse from(PricingRule rule, ZoneId displayTimeZone) {
        return new PricingRuleResponse(
                rule.getPricingRuleId(),
                rule.getLotId(),
                rule.getVehicleType(),
                rule.getHourlyRate(),
                rule.getGracePeriodMinutes(),
                rule.getBillingIncrementMinutes(),
                rule.getEffectiveFrom().atZone(displayTimeZone),
                rule.getEffectiveUntil() == null
                        ? null
                        : rule.getEffectiveUntil().atZone(displayTimeZone),
                rule.getStatus(),
                rule.getCreatedAt() == null ? null : rule.getCreatedAt().atZone(displayTimeZone),
                rule.getUpdatedAt() == null ? null : rule.getUpdatedAt().atZone(displayTimeZone));
    }
}
