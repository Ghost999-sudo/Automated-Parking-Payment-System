package com.parking.vehicle.entity;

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
@Table(name = "vehicles")
public class Vehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "vehicle_id")
    private Long vehicleId;

    @Column(name = "owner_id")
    private Long ownerId;

    @Column(name = "plate_number", nullable = false, unique = true, length = 20)
    private String plateNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "vehicle_type", nullable = false, length = 20)
    private VehicleType vehicleType;

    @Column(name = "make", length = 100)
    private String make;

    @Column(name = "model", length = 100)
    private String model;

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private Instant updatedAt;

    protected Vehicle() {
    }

    public Vehicle(Long ownerId, String plateNumber, VehicleType vehicleType, String make, String model) {
        this.ownerId = ownerId;
        this.plateNumber = plateNumber;
        this.vehicleType = vehicleType;
        this.make = make;
        this.model = model;
    }

    public Long getVehicleId() {
        return vehicleId;
    }

    public Long getOwnerId() {
        return ownerId;
    }

    public String getPlateNumber() {
        return plateNumber;
    }

    public VehicleType getVehicleType() {
        return vehicleType;
    }

    public String getMake() {
        return make;
    }

    public String getModel() {
        return model;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void update(Long ownerId, String plateNumber, VehicleType vehicleType, String make, String model) {
        this.ownerId = ownerId;
        this.plateNumber = plateNumber;
        this.vehicleType = vehicleType;
        this.make = make;
        this.model = model;
    }
}
