package com.parking.parkinglot.service;

import com.parking.audit.service.AuditService;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.common.persistence.EntityRefresher;
import com.parking.parkinglot.dto.CreateParkingLotRequest;
import com.parking.parkinglot.dto.OccupancyResponse;
import com.parking.parkinglot.dto.ParkingLotResponse;
import com.parking.parkinglot.dto.UpdateParkingLotRequest;
import com.parking.parkinglot.entity.ParkingLot;
import com.parking.parkinglot.repository.ParkingLotRepository;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ParkingLotService {

    private final ParkingLotRepository parkingLotRepository;
    private final AuditService auditService;
    private final EntityRefresher entityRefresher;
    private final ZoneId displayTimeZone;

    public ParkingLotService(
            ParkingLotRepository parkingLotRepository,
            AuditService auditService,
            EntityRefresher entityRefresher,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone) {
        this.parkingLotRepository = parkingLotRepository;
        this.auditService = auditService;
        this.entityRefresher = entityRefresher;
        this.displayTimeZone = displayTimeZone;
    }

    public List<ParkingLotResponse> findAll() {
        return parkingLotRepository.findAll(Sort.by("lotId")).stream()
                .map(this::toResponse)
                .toList();
    }

    public ParkingLotResponse findById(Long lotId) {
        return toResponse(requireLot(lotId));
    }

    @Transactional
    public ParkingLotResponse create(
            CreateParkingLotRequest request, Long actorId, String ipAddress) {
        ParkingLot lot = new ParkingLot(
                request.lotName().trim(),
                request.location().trim(),
                request.totalCapacity(),
                request.status());

        ParkingLot saved;
        try {
            saved = parkingLotRepository.saveAndFlush(lot);
        } catch (DataIntegrityViolationException exception) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.BAD_REQUEST.code(),
                    "The parking facility could not be created");
        }
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "PARKING_LOT_CREATED",
                "PARKING_LOT",
                saved.getLotId(),
                Map.of("lotName", saved.getLotName(), "totalCapacity", saved.getTotalCapacity()),
                ipAddress);
        return toResponse(saved);
    }

    @Transactional
    public ParkingLotResponse update(
            Long lotId, UpdateParkingLotRequest request, Long actorId, String ipAddress) {
        ParkingLot lot = requireLot(lotId);
        lot.update(
                request.lotName().trim(),
                request.location().trim(),
                request.totalCapacity(),
                request.status());

        ParkingLot saved = parkingLotRepository.saveAndFlush(lot);
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "PARKING_LOT_UPDATED",
                "PARKING_LOT",
                saved.getLotId(),
                Map.of("lotName", saved.getLotName(), "totalCapacity", saved.getTotalCapacity()),
                ipAddress);
        return toResponse(saved);
    }

    public OccupancyResponse occupancy(Long lotId) {
        ParkingLot lot = requireLot(lotId);
        long occupied = parkingLotRepository.countOccupiedSpaces(lotId);
        long available = Math.max(0, lot.getTotalCapacity() - occupied);

        return new OccupancyResponse(
                lot.getLotId(),
                lot.getLotName(),
                lot.getStatus(),
                lot.getTotalCapacity(),
                occupied,
                available);
    }

    private ParkingLot requireLot(Long lotId) {
        return parkingLotRepository.findById(lotId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.PARKING_LOT_NOT_FOUND.code(),
                        "Parking facility not found"));
    }

    private ParkingLotResponse toResponse(ParkingLot lot) {
        return ParkingLotResponse.from(lot, displayTimeZone);
    }
}
