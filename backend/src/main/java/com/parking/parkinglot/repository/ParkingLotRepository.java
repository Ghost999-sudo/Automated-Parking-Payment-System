package com.parking.parkinglot.repository;

import com.parking.parkinglot.entity.ParkingLot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ParkingLotRepository extends JpaRepository<ParkingLot, Long> {

    @Query(value = """
            select count(*) from parking_sessions ps
            where ps.lot_id = :lotId
              and ps.status in ('ACTIVE', 'AWAITING_PAYMENT')
            """, nativeQuery = true)
    long countOccupiedSpaces(@Param("lotId") Long lotId);
}
