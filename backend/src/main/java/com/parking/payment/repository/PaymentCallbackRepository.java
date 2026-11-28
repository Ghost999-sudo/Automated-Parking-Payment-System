package com.parking.payment.repository;

import com.parking.payment.entity.PaymentCallback;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentCallbackRepository extends JpaRepository<PaymentCallback, Long> {

    Optional<PaymentCallback> findByProviderNameAndProviderEventId(
            String providerName, String providerEventId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from PaymentCallback c "
            + "where c.providerName = :providerName and c.providerEventId = :providerEventId")
    Optional<PaymentCallback> findByProviderNameAndProviderEventIdForUpdate(
            @Param("providerName") String providerName,
            @Param("providerEventId") String providerEventId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from PaymentCallback c where c.callbackId = :callbackId")
    Optional<PaymentCallback> findByIdForUpdate(@Param("callbackId") Long callbackId);

    List<PaymentCallback> findByCheckoutRequestId(String checkoutRequestId);
}
