package com.parking.session.repository;

import com.parking.session.entity.ParkingSession;
import com.parking.session.entity.ParkingSessionStatus;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ParkingSessionRepository
        extends JpaRepository<ParkingSession, Long>, JpaSpecificationExecutor<ParkingSession> {

    List<ParkingSession> findByStatusIn(List<ParkingSessionStatus> statuses, Sort sort);

    Page<ParkingSession> findByStatusIn(List<ParkingSessionStatus> statuses, Pageable pageable);

    @Query("select s from ParkingSession s "
            + "where s.status in :statuses "
            + "and s.vehicleId in (select v.vehicleId from Vehicle v where v.ownerId = :ownerId)")
    List<ParkingSession> findByStatusInAndVehicleOwnerId(
            @Param("statuses") Collection<ParkingSessionStatus> statuses,
            @Param("ownerId") Long ownerId,
            Sort sort);

    @Query("select s from ParkingSession s "
            + "where s.status in :statuses "
            + "and s.vehicleId in (select v.vehicleId from Vehicle v where v.ownerId = :ownerId)")
    Page<ParkingSession> findByStatusInAndVehicleOwnerId(
            @Param("statuses") Collection<ParkingSessionStatus> statuses,
            @Param("ownerId") Long ownerId,
            Pageable pageable);

    List<ParkingSession> findByVehicleId(Long vehicleId, Sort sort);

    Page<ParkingSession> findByVehicleId(Long vehicleId, Pageable pageable);

    Optional<ParkingSession> findByTicketTokenHash(String ticketTokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from ParkingSession s where s.sessionId = :sessionId")
    Optional<ParkingSession> findByIdForUpdate(@Param("sessionId") Long sessionId);

    boolean existsByVehicleIdAndLotIdAndStatusIn(
            Long vehicleId, Long lotId, List<ParkingSessionStatus> statuses);

    long countByStatus(ParkingSessionStatus status);

    long countByStatusIn(List<ParkingSessionStatus> statuses);

    List<ParkingSession> findByStatus(ParkingSessionStatus status);

    List<ParkingSession> findTop10ByOrderByEntryTimeDesc();
}
