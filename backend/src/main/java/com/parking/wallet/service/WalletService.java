package com.parking.wallet.service;

import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.common.persistence.EntityRefresher;
import com.parking.wallet.dto.WalletResponse;
import com.parking.wallet.dto.WalletTransactionResponse;
import com.parking.wallet.entity.Wallet;
import com.parking.wallet.entity.WalletStatus;
import com.parking.wallet.entity.WalletTransaction;
import com.parking.wallet.entity.WalletTransactionType;
import com.parking.wallet.repository.WalletRepository;
import com.parking.wallet.repository.WalletTransactionRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class WalletService {

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository transactionRepository;
    private final EntityRefresher entityRefresher;
    private final Clock clock;
    private final ZoneId displayTimeZone;

    public WalletService(
            WalletRepository walletRepository,
            WalletTransactionRepository transactionRepository,
            EntityRefresher entityRefresher,
            Clock clock,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone) {
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
        this.entityRefresher = entityRefresher;
        this.clock = clock;
        this.displayTimeZone = displayTimeZone;
    }

    /** Returns the owner's wallet, creating an empty one on first access. */
    @Transactional
    public WalletResponse getOrCreate(Long ownerId) {
        Wallet wallet = walletRepository.findByOwnerIdForUpdate(ownerId).orElseGet(() -> {
            Wallet created = walletRepository.saveAndFlush(
                    new Wallet(ownerId, BigDecimal.ZERO.setScale(2), WalletStatus.ACTIVE));
            entityRefresher.refresh(created);
            return created;
        });
        ensureActive(wallet);
        return WalletResponse.from(wallet, displayTimeZone);
    }

    public List<WalletTransactionResponse> transactions(Long ownerId) {
        return walletRepository.findByOwnerId(ownerId)
                .map(wallet -> transactionRepository.findByWalletId(
                        wallet.getWalletId(), Sort.by("createdAt").descending())
                        .stream()
                        .map(transaction -> WalletTransactionResponse.from(transaction, displayTimeZone))
                        .toList())
                .orElse(List.of());
    }

    /** Credits a wallet and writes its ledger entry atomically. Reference codes are unique. */
    @Transactional
    public void credit(Long ownerId, BigDecimal amount, String referenceCode) {
        if (transactionRepository.findByReferenceCode(referenceCode).isPresent()) {
            return;
        }
        Wallet wallet = walletRepository.findByOwnerIdForUpdate(ownerId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.WALLET_NOT_FOUND.code(), "Wallet not found"));
        ensureActive(wallet);

        BigDecimal newBalance = wallet.getBalance().add(amount);
        wallet.setBalance(newBalance);
        walletRepository.saveAndFlush(wallet);
        entityRefresher.refresh(wallet);

        transactionRepository.saveAndFlush(new WalletTransaction(
                wallet.getWalletId(),
                null,
                amount,
                WalletTransactionType.DEPOSIT,
                referenceCode,
                newBalance));
    }

    /** Deducts a parking payment from a locked wallet and records the ledger entry. */
    @Transactional
    public WalletTransaction debitForPayment(Long ownerId, BigDecimal amount, Long paymentId) {
        Wallet wallet = walletRepository.findByOwnerIdForUpdate(ownerId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.WALLET_NOT_FOUND.code(), "Wallet not found"));
        ensureActive(wallet);
        if (wallet.getBalance().compareTo(amount) < 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    ErrorCode.INSUFFICIENT_WALLET_BALANCE.code(),
                    "The wallet has insufficient balance for this payment");
        }

        BigDecimal newBalance = wallet.getBalance().subtract(amount);
        wallet.setBalance(newBalance);
        walletRepository.saveAndFlush(wallet);
        entityRefresher.refresh(wallet);

        return transactionRepository.saveAndFlush(new WalletTransaction(
                wallet.getWalletId(),
                paymentId,
                amount,
                WalletTransactionType.PARKING_DEDUCTION,
                "WDEP-" + UUID.randomUUID(),
                newBalance));
    }

    private static void ensureActive(Wallet wallet) {
        if (wallet.getStatus() != WalletStatus.ACTIVE) {
            throw new ApiException(
                    HttpStatus.CONFLICT, ErrorCode.WALLET_INACTIVE.code(), "Wallet is not active");
        }
    }
}
