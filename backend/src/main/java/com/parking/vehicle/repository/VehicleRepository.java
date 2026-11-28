package com.parking.vehicle.repository;

import com.parking.vehicle.entity.Vehicle;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {

    Optional<Vehicle> findByPlateNumber(String plateNumber);

    boolean existsByPlateNumber(String plateNumber);

    boolean existsByPlateNumberAndVehicleIdNot(String plateNumber, Long vehicleId);

    List<Vehicle> findAllByOwnerId(Long ownerId, Sort sort);

    List<Vehicle> findByPlateNumberContaining(String plateNumber, Sort sort);

    List<Vehicle> findByPlateNumberContainingAndOwnerId(String plateNumber, Long ownerId, Sort sort);
}
