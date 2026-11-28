package com.parking.parkinglot.repository;

import com.parking.parkinglot.entity.ParkingLot;
import com.parking.parkinglot.entity.ParkingLotStatus;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ParkingLotRepository extends JpaRepository<ParkingLot, Long> {

    List<ParkingLot> findByStatus(ParkingLotStatus status);

    @Query(value = """
            select count(*) from parking_sessions ps
            where ps.lot_id = :lotId
              and ps.status in ('ACTIVE', 'AWAITING_PAYMENT')
            """, nativeQuery = true)
    long countOccupiedSpaces(@Param("lotId") Long lotId);

    /**
     * Locks the facility row for the duration of a check-in transaction so concurrent
     * entries cannot exceed capacity.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from ParkingLot p where p.lotId = :lotId")
    Optional<ParkingLot> findByIdForUpdate(@Param("lotId") Long lotId);
}
