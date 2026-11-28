package com.parking.pricing.dto;

import com.parking.pricing.entity.PricingRuleStatus;
import jakarta.validation.constraints.NotNull;

public record PricingRuleStatusRequest(@NotNull PricingRuleStatus status) {
}
