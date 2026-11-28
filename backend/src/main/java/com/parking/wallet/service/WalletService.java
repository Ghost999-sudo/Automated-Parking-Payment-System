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
import java.math.RoundingMode;
import java.time.Clock;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class WalletService {

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository transactionRepository;
    private final EntityRefresher entityRefresher;
    private final Clock clock;
    private final ZoneId displayTimeZone;
    private final TransactionTemplate provisioningTransaction;

    public WalletService(
            WalletRepository walletRepository,
            WalletTransactionRepository transactionRepository,
            EntityRefresher entityRefresher,
            Clock clock,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone,
            PlatformTransactionManager transactionManager) {
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
        this.entityRefresher = entityRefresher;
        this.clock = clock;
        this.displayTimeZone = displayTimeZone;
        this.provisioningTransaction = new TransactionTemplate(transactionManager);
        this.provisioningTransaction.setPropagationBehavior(
                TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    /** Returns the owner's wallet, safely provisioning it once on first access. */
    public WalletResponse getOrCreate(Long ownerId) {
        Wallet wallet = findOrCreate(ownerId);
        ensureActive(wallet);
        return WalletResponse.from(wallet, displayTimeZone);
    }

    private Wallet findOrCreate(Long ownerId) {
        try {
            return provisioningTransaction.execute(status -> {
                Wallet existing = walletRepository.findByOwnerIdForUpdate(ownerId).orElse(null);
                if (existing != null) {
                    return existing;
                }
                Wallet created = walletRepository.saveAndFlush(
                        new Wallet(ownerId, BigDecimal.ZERO.setScale(2), WalletStatus.ACTIVE));
                entityRefresher.refresh(created);
                return created;
            });
        } catch (DataIntegrityViolationException duplicate) {
            return provisioningTransaction.execute(status -> walletRepository
                    .findByOwnerIdForUpdate(ownerId)
                    .orElseThrow(() -> new ApiException(
                            HttpStatus.NOT_FOUND, ErrorCode.WALLET_NOT_FOUND.code(), "Wallet not found")));
        }
    }

    public Page<WalletTransactionResponse> transactions(Long ownerId, Pageable pageable) {
        return walletRepository.findByOwnerId(ownerId)
                .map(wallet -> transactionRepository.findByWalletId(wallet.getWalletId(), pageable)
                        .map(transaction -> WalletTransactionResponse.from(transaction, displayTimeZone)))
                .orElseGet(() -> new PageImpl<>(List.of(), pageable, 0));
    }

    /** Credits a wallet and writes its ledger entry atomically. Reference codes are unique. */
    @Transactional
    public void credit(Long ownerId, BigDecimal amount, String referenceCode) {
        BigDecimal normalizedAmount = normalizeAmount(amount);
        if (transactionRepository.findByReferenceCode(referenceCode).isPresent()) {
            return;
        }
        Wallet wallet = walletRepository.findByOwnerIdForUpdate(ownerId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.WALLET_NOT_FOUND.code(), "Wallet not found"));
        ensureActive(wallet);

        BigDecimal newBalance = wallet.getBalance().add(normalizedAmount);
        wallet.setBalance(newBalance);
        walletRepository.saveAndFlush(wallet);
        entityRefresher.refresh(wallet);

        transactionRepository.saveAndFlush(new WalletTransaction(
                wallet.getWalletId(),
                null,
                normalizedAmount,
                WalletTransactionType.DEPOSIT,
                referenceCode,
                newBalance));
    }

    /** Deducts a parking payment from a locked wallet and records the ledger entry. */
    @Transactional
    public WalletTransaction debitForPayment(Long ownerId, BigDecimal amount, Long paymentId) {
        WalletTransaction existing = transactionRepository
                .findByPaymentIdAndTransactionType(paymentId, WalletTransactionType.PARKING_DEDUCTION)
                .orElse(null);
        if (existing != null) {
            return existing;
        }

        BigDecimal normalizedAmount = normalizeAmount(amount);
        Wallet wallet = walletRepository.findByOwnerIdForUpdate(ownerId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.WALLET_NOT_FOUND.code(), "Wallet not found"));
        ensureActive(wallet);
        if (wallet.getBalance().compareTo(normalizedAmount) < 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    ErrorCode.INSUFFICIENT_WALLET_BALANCE.code(),
                    "The wallet has insufficient balance for this payment");
        }

        BigDecimal newBalance = wallet.getBalance().subtract(normalizedAmount);
        wallet.setBalance(newBalance);
        walletRepository.saveAndFlush(wallet);
        entityRefresher.refresh(wallet);

        return transactionRepository.saveAndFlush(new WalletTransaction(
                wallet.getWalletId(),
                paymentId,
                normalizedAmount,
                WalletTransactionType.PARKING_DEDUCTION,
                "WDEP-" + UUID.randomUUID(),
                newBalance));
    }

    private static BigDecimal normalizeAmount(BigDecimal amount) {
        if (amount == null || amount.signum() <= 0 || amount.stripTrailingZeros().scale() > 2) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_FAILED.code(),
                    "Amount must be positive with at most two decimal places");
        }
        return amount.setScale(2, RoundingMode.HALF_UP);
    }

    private static void ensureActive(Wallet wallet) {
        if (wallet.getStatus() != WalletStatus.ACTIVE) {
            throw new ApiException(
                    HttpStatus.CONFLICT, ErrorCode.WALLET_INACTIVE.code(), "Wallet is not active");
        }
    }
}
