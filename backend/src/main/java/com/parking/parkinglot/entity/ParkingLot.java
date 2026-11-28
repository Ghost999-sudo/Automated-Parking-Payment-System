package com.parking.parkinglot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "parking_lots")
public class ParkingLot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "lot_id")
    private Long lotId;

    @Column(name = "lot_name", nullable = false, length = 150)
    private String lotName;

    @Column(name = "location", nullable = false, length = 255)
    private String location;

    @Column(name = "total_capacity", nullable = false)
    private Integer totalCapacity;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private ParkingLotStatus status;

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private Instant updatedAt;

    protected ParkingLot() {
    }

    public ParkingLot(String lotName, String location, Integer totalCapacity, ParkingLotStatus status) {
        this.lotName = lotName;
        this.location = location;
        this.totalCapacity = totalCapacity;
        this.status = status;
    }

    public Long getLotId() {
        return lotId;
    }

    public String getLotName() {
        return lotName;
    }

    public String getLocation() {
        return location;
    }

    public Integer getTotalCapacity() {
        return totalCapacity;
    }

    public ParkingLotStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void update(String lotName, String location, Integer totalCapacity, ParkingLotStatus status) {
        this.lotName = lotName;
        this.location = location;
        this.totalCapacity = totalCapacity;
        this.status = status;
    }
}
