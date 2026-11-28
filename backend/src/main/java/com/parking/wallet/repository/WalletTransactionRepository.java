package com.parking.wallet.repository;

import com.parking.wallet.entity.WalletTransaction;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WalletTransactionRepository extends JpaRepository<WalletTransaction, Long> {

    List<WalletTransaction> findByWalletId(Long walletId, Sort sort);

    Optional<WalletTransaction> findByReferenceCode(String referenceCode);
}
