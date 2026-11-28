package com.parking.wallet.repository;

import com.parking.wallet.entity.WalletTransaction;
import com.parking.wallet.entity.WalletTransactionType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WalletTransactionRepository extends JpaRepository<WalletTransaction, Long> {

    List<WalletTransaction> findByWalletId(Long walletId, Sort sort);

    Page<WalletTransaction> findByWalletId(Long walletId, Pageable pageable);

    Optional<WalletTransaction> findByReferenceCode(String referenceCode);

    Optional<WalletTransaction> findByPaymentIdAndTransactionType(
            Long paymentId, WalletTransactionType transactionType);
}
