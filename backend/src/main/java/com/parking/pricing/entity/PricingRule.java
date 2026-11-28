package com.parking.pricing.entity;

import com.parking.vehicle.entity.VehicleType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "pricing_rules")
public class PricingRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pricing_rule_id")
    private Long pricingRuleId;

    @Column(name = "lot_id", nullable = false)
    private Long lotId;

    @Enumerated(EnumType.STRING)
    @Column(name = "vehicle_type", nullable = false, length = 20)
    private VehicleType vehicleType;

    @Column(name = "hourly_rate", nullable = false, precision = 12, scale = 2)
    private BigDecimal hourlyRate;

    @Column(name = "grace_period_minutes", nullable = false)
    private Integer gracePeriodMinutes;

    @Column(name = "billing_increment_minutes", nullable = false)
    private Integer billingIncrementMinutes;

    @Column(name = "effective_from", nullable = false)
    private Instant effectiveFrom;

    @Column(name = "effective_until")
    private Instant effectiveUntil;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private PricingRuleStatus status;

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private Instant updatedAt;

    protected PricingRule() {
    }

    public PricingRule(
            Long lotId,
            VehicleType vehicleType,
            BigDecimal hourlyRate,
            Integer gracePeriodMinutes,
            Integer billingIncrementMinutes,
            Instant effectiveFrom,
            Instant effectiveUntil,
            PricingRuleStatus status) {
        this.lotId = lotId;
        this.vehicleType = vehicleType;
        this.hourlyRate = hourlyRate;
        this.gracePeriodMinutes = gracePeriodMinutes;
        this.billingIncrementMinutes = billingIncrementMinutes;
        this.effectiveFrom = effectiveFrom;
        this.effectiveUntil = effectiveUntil;
        this.status = status;
    }

    public Long getPricingRuleId() {
        return pricingRuleId;
    }

    public Long getLotId() {
        return lotId;
    }

    public VehicleType getVehicleType() {
        return vehicleType;
    }

    public BigDecimal getHourlyRate() {
        return hourlyRate;
    }

    public Integer getGracePeriodMinutes() {
        return gracePeriodMinutes;
    }

    public Integer getBillingIncrementMinutes() {
        return billingIncrementMinutes;
    }

    public Instant getEffectiveFrom() {
        return effectiveFrom;
    }

    public Instant getEffectiveUntil() {
        return effectiveUntil;
    }

    public PricingRuleStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void update(
            Long lotId,
            VehicleType vehicleType,
            BigDecimal hourlyRate,
            Integer gracePeriodMinutes,
            Integer billingIncrementMinutes,
            Instant effectiveFrom,
            Instant effectiveUntil,
            PricingRuleStatus status) {
        this.lotId = lotId;
        this.vehicleType = vehicleType;
        this.hourlyRate = hourlyRate;
        this.gracePeriodMinutes = gracePeriodMinutes;
        this.billingIncrementMinutes = billingIncrementMinutes;
        this.effectiveFrom = effectiveFrom;
        this.effectiveUntil = effectiveUntil;
        this.status = status;
    }

    public void setStatus(PricingRuleStatus status) {
        this.status = status;
    }
}
