package com.parking.wallet.repository;

import com.parking.wallet.entity.WalletDepositRequest;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WalletDepositRequestRepository extends JpaRepository<WalletDepositRequest, Long> {

    Optional<WalletDepositRequest> findByIdempotencyKey(String idempotencyKey);

    Optional<WalletDepositRequest> findByCheckoutRequestId(String checkoutRequestId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from WalletDepositRequest r where r.checkoutRequestId = :checkoutRequestId")
    Optional<WalletDepositRequest> findByCheckoutRequestIdForUpdate(
            @Param("checkoutRequestId") String checkoutRequestId);
}
