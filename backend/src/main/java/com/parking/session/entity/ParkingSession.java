package com.parking.session.entity;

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
@Table(name = "parking_sessions")
public class ParkingSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "session_id")
    private Long sessionId;

    @Column(name = "vehicle_id", nullable = false)
    private Long vehicleId;

    @Column(name = "lot_id", nullable = false)
    private Long lotId;

    @Column(name = "attendant_id", nullable = false)
    private Long attendantId;

    @Column(name = "pricing_rule_id")
    private Long pricingRuleId;

    @Column(name = "ticket_token_hash", length = 64)
    private String ticketTokenHash;

    @Column(name = "entry_time", nullable = false)
    private Instant entryTime;

    @Column(name = "exit_time")
    private Instant exitTime;

    @Column(name = "hourly_rate_snapshot", nullable = false, precision = 12, scale = 2)
    private BigDecimal hourlyRateSnapshot;

    @Column(name = "grace_period_snapshot", nullable = false)
    private Integer gracePeriodSnapshot;

    @Column(name = "billing_increment_snapshot", nullable = false)
    private Integer billingIncrementSnapshot;

    @Column(name = "calculated_fee", precision = 12, scale = 2)
    private BigDecimal calculatedFee;

    @Column(name = "currency", nullable = false, length = 3)
    private String currency;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private ParkingSessionStatus status;

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private Instant updatedAt;

    // active_vehicle_id is a STORED generated column in MariaDB. It is deliberately
    // unmapped so Hibernate never writes to it.

    protected ParkingSession() {
    }

    public ParkingSession(
            Long vehicleId,
            Long lotId,
            Long attendantId,
            Long pricingRuleId,
            String ticketTokenHash,
            Instant entryTime,
            BigDecimal hourlyRateSnapshot,
            Integer gracePeriodSnapshot,
            Integer billingIncrementSnapshot,
            String currency,
            ParkingSessionStatus status) {
        this.vehicleId = vehicleId;
        this.lotId = lotId;
        this.attendantId = attendantId;
        this.pricingRuleId = pricingRuleId;
        this.ticketTokenHash = ticketTokenHash;
        this.entryTime = entryTime;
        this.hourlyRateSnapshot = hourlyRateSnapshot;
        this.gracePeriodSnapshot = gracePeriodSnapshot;
        this.billingIncrementSnapshot = billingIncrementSnapshot;
        this.currency = currency;
        this.status = status;
    }

    public Long getSessionId() {
        return sessionId;
    }

    public Long getVehicleId() {
        return vehicleId;
    }

    public Long getLotId() {
        return lotId;
    }

    public Long getAttendantId() {
        return attendantId;
    }

    public Long getPricingRuleId() {
        return pricingRuleId;
    }

    public String getTicketTokenHash() {
        return ticketTokenHash;
    }

    public Instant getEntryTime() {
        return entryTime;
    }

    public Instant getExitTime() {
        return exitTime;
    }

    public BigDecimal getHourlyRateSnapshot() {
        return hourlyRateSnapshot;
    }

    public Integer getGracePeriodSnapshot() {
        return gracePeriodSnapshot;
    }

    public Integer getBillingIncrementSnapshot() {
        return billingIncrementSnapshot;
    }

    public BigDecimal getCalculatedFee() {
        return calculatedFee;
    }

    public String getCurrency() {
        return currency;
    }

    public ParkingSessionStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setTicketTokenHash(String ticketTokenHash) {
        this.ticketTokenHash = ticketTokenHash;
    }

    public void setCalculatedFee(BigDecimal calculatedFee) {
        this.calculatedFee = calculatedFee;
    }

    public void setExitTime(Instant exitTime) {
        this.exitTime = exitTime;
    }

    public void setStatus(ParkingSessionStatus status) {
        this.status = status;
    }
}
