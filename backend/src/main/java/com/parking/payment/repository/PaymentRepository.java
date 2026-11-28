package com.parking.payment.repository;

import com.parking.payment.entity.Payment;
import com.parking.payment.entity.PaymentStatus;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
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

public interface PaymentRepository
        extends JpaRepository<Payment, Long>, JpaSpecificationExecutor<Payment> {

    List<Payment> findBySessionId(Long sessionId, Sort sort);

    @Query("""
            select p from Payment p
            where (:ownerId is null or exists (
                select 1 from ParkingSession s, Vehicle v
                where s.sessionId = p.sessionId
                  and s.vehicleId = v.vehicleId
                  and v.ownerId = :ownerId))
              and (:sessionId is null or p.sessionId = :sessionId)
              and (:status is null or p.paymentStatus = :status)
            """)
    Page<Payment> findByFilters(
            @Param("ownerId") Long ownerId,
            @Param("sessionId") Long sessionId,
            @Param("status") PaymentStatus status,
            Pageable pageable);

    Optional<Payment> findByIdempotencyKey(String idempotencyKey);

    Optional<Payment> findByProviderReference(String providerReference);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.providerReference = :providerReference")
    Optional<Payment> findByProviderReferenceForUpdate(@Param("providerReference") String providerReference);

    @Query("select p.amount from Payment p "
            + "where p.sessionId = :sessionId and p.paymentStatus = :status")
    List<BigDecimal> findAmountsBySessionIdAndStatus(
            @Param("sessionId") Long sessionId, @Param("status") PaymentStatus status);

    @Query(value = "select p.* from payments p "
            + "join parking_sessions s on s.session_id = p.session_id "
            + "join vehicles v on v.vehicle_id = s.vehicle_id "
            + "where v.owner_id = :ownerId order by p.created_at desc",
            nativeQuery = true)
    List<Payment> findByOwnerId(@Param("ownerId") Long ownerId);

    List<Payment> findTop10ByOrderByCreatedAtDesc();
}
