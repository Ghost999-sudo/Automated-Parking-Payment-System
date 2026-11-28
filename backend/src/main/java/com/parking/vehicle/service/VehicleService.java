package com.parking.vehicle.service;

import com.parking.audit.service.AuditService;
import com.parking.auth.service.AuthenticatedUser;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.common.persistence.EntityRefresher;
import com.parking.user.entity.User;
import com.parking.user.entity.UserRole;
import com.parking.user.repository.UserRepository;
import com.parking.vehicle.dto.CreateVehicleRequest;
import com.parking.vehicle.dto.UpdateVehicleRequest;
import com.parking.vehicle.dto.VehicleResponse;
import com.parking.vehicle.entity.Vehicle;
import com.parking.vehicle.repository.VehicleRepository;
import java.time.ZoneId;
import java.util.Locale;
import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class VehicleService {

    private final VehicleRepository vehicleRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final EntityRefresher entityRefresher;
    private final ZoneId displayTimeZone;

    public VehicleService(
            VehicleRepository vehicleRepository,
            UserRepository userRepository,
            AuditService auditService,
            EntityRefresher entityRefresher,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone) {
        this.vehicleRepository = vehicleRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.entityRefresher = entityRefresher;
        this.displayTimeZone = displayTimeZone;
    }

    public Page<VehicleResponse> findAll(
            String plateNumber, Long ownerId, AuthenticatedUser principal, Pageable pageable) {
        Long effectiveOwnerId = ownerId;
        if (principal.role() == UserRole.OWNER) {
            effectiveOwnerId = principal.userId();
        }

        Page<Vehicle> vehicles;
        if (plateNumber != null && !plateNumber.isBlank()) {
            String normalized = normalizePlate(plateNumber);
            vehicles = effectiveOwnerId == null
                    ? vehicleRepository.findByPlateNumberContaining(normalized, pageable)
                    : vehicleRepository.findByPlateNumberContainingAndOwnerId(
                            normalized, effectiveOwnerId, pageable);
        } else {
            vehicles = effectiveOwnerId == null
                    ? vehicleRepository.findAll(pageable)
                    : vehicleRepository.findAllByOwnerId(effectiveOwnerId, pageable);
        }

        return vehicles.map(this::toResponse);
    }

    public VehicleResponse findById(Long vehicleId, AuthenticatedUser principal) {
        Vehicle vehicle = requireVehicle(vehicleId);
        ensureOwnerMayAccess(vehicle, principal);
        return toResponse(vehicle);
    }

    @Transactional
    public VehicleResponse create(CreateVehicleRequest request, Long actorId, String ipAddress) {
        String plateNumber = normalizePlate(request.plateNumber());
        validateOwner(request.ownerId());
        ensurePlateIsAvailable(plateNumber, null);

        Vehicle vehicle = new Vehicle(
                request.ownerId(),
                plateNumber,
                request.vehicleType(),
                trimToNull(request.make()),
                trimToNull(request.model()));

        Vehicle saved;
        try {
            saved = vehicleRepository.saveAndFlush(vehicle);
        } catch (DataIntegrityViolationException exception) {
            throw duplicatePlate();
        }
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "VEHICLE_REGISTERED",
                "VEHICLE",
                saved.getVehicleId(),
                Map.of("plateNumber", plateNumber, "vehicleType", saved.getVehicleType().name()),
                ipAddress);
        return toResponse(saved);
    }

    @Transactional
    public VehicleResponse update(
            Long vehicleId, UpdateVehicleRequest request, Long actorId, String ipAddress) {
        Vehicle vehicle = requireVehicle(vehicleId);
        String plateNumber = normalizePlate(request.plateNumber());
        validateOwner(request.ownerId());
        ensurePlateIsAvailable(plateNumber, vehicleId);

        vehicle.update(
                request.ownerId(),
                plateNumber,
                request.vehicleType(),
                trimToNull(request.make()),
                trimToNull(request.model()));

        Vehicle saved = vehicleRepository.saveAndFlush(vehicle);
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "VEHICLE_UPDATED",
                "VEHICLE",
                saved.getVehicleId(),
                Map.of("plateNumber", plateNumber, "vehicleType", saved.getVehicleType().name()),
                ipAddress);
        return toResponse(saved);
    }

    private Vehicle requireVehicle(Long vehicleId) {
        return vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.VEHICLE_NOT_FOUND.code(),
                        "Vehicle not found"));
    }

    private void ensureOwnerMayAccess(Vehicle vehicle, AuthenticatedUser principal) {
        if (principal.role() == UserRole.OWNER
                && !principal.userId().equals(vehicle.getOwnerId())) {
            throw new ApiException(
                    HttpStatus.NOT_FOUND,
                    ErrorCode.VEHICLE_NOT_FOUND.code(),
                    "Vehicle not found");
        }
    }

    private void validateOwner(Long ownerId) {
        if (ownerId == null) {
            return;
        }
        User owner = userRepository.findById(ownerId).orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_OWNER.code(),
                "The selected owner does not exist"));

        if (owner.getRole() != UserRole.OWNER || !owner.isActive()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.INVALID_OWNER.code(),
                    "The selected user must be an active owner");
        }
    }

    private void ensurePlateIsAvailable(String plateNumber, Long vehicleId) {
        boolean exists = vehicleId == null
                ? vehicleRepository.existsByPlateNumber(plateNumber)
                : vehicleRepository.existsByPlateNumberAndVehicleIdNot(plateNumber, vehicleId);
        if (exists) {
            throw duplicatePlate();
        }
    }

    private static ApiException duplicatePlate() {
        return new ApiException(
                HttpStatus.CONFLICT,
                ErrorCode.VEHICLE_ALREADY_EXISTS.code(),
                "A vehicle with this registration number is already registered");
    }

    private VehicleResponse toResponse(Vehicle vehicle) {
        return VehicleResponse.from(vehicle, displayTimeZone);
    }

    static String normalizePlate(String plateNumber) {
        return plateNumber.trim().toUpperCase(Locale.ROOT).replaceAll("\\s+", "");
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
