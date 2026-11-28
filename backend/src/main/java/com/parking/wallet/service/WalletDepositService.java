package com.parking.wallet.service;

import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.common.persistence.EntityRefresher;
import com.parking.payment.mpesa.MpesaGateway;
import com.parking.wallet.entity.WalletDepositRequest;
import com.parking.wallet.entity.WalletDepositRequestStatus;
import com.parking.wallet.repository.WalletDepositRequestRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/** Persists wallet deposit attempts before STK push and verifies them before crediting. */
@Service
public class WalletDepositService {

    private final WalletDepositRequestRepository repository;
    private final WalletService walletService;
    private final MpesaGateway mpesaGateway;
    private final EntityRefresher entityRefresher;
    private final Clock clock;
    private final TransactionTemplate transactionTemplate;

    public WalletDepositService(
            WalletDepositRequestRepository repository,
            WalletService walletService,
            MpesaGateway mpesaGateway,
            EntityRefresher entityRefresher,
            Clock clock,
            PlatformTransactionManager transactionManager) {
        this.repository = repository;
        this.walletService = walletService;
        this.mpesaGateway = mpesaGateway;
        this.entityRefresher = entityRefresher;
        this.clock = clock;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public DepositInitiation initiate(Long ownerId, BigDecimal amount, String phoneNumber) {
        BigDecimal normalizedAmount = normalizeAmount(amount);
        String accountReference = "WALLET-" + ownerId;
        String idempotencyKey = "WD-" + UUID.randomUUID();

        walletService.getOrCreate(ownerId);
        Long requestId = transactionTemplate.execute(status -> {
            WalletDepositRequest request = new WalletDepositRequest(
                    ownerId,
                    normalizedAmount,
                    phoneNumber,
                    accountReference,
                    idempotencyKey,
                    WalletDepositRequestStatus.PENDING);
            WalletDepositRequest saved = repository.saveAndFlush(request);
            entityRefresher.refresh(saved);
            return saved.getDepositRequestId();
        });

        MpesaGateway.StkPushResult result;
        try {
            result = mpesaGateway.stkPush(
                    phoneNumber, normalizedAmount, accountReference, "Wallet deposit", idempotencyKey);
            if (result == null || result.checkoutRequestId() == null || result.checkoutRequestId().isBlank()) {
                throw new ApiException(
                        HttpStatus.BAD_GATEWAY,
                        ErrorCode.PAYMENT_INITIATION_FAILED.code(),
                        "Wallet deposit initiation did not return a checkout reference");
            }
        } catch (RuntimeException exception) {
            Long failedRequestId = requestId;
            transactionTemplate.executeWithoutResult(status -> markFailed(failedRequestId));
            throw exception;
        }

        Long completedRequestId = requestId;
        MpesaGateway.StkPushResult completedResult = result;
        transactionTemplate.executeWithoutResult(status -> {
            WalletDepositRequest request = repository.findById(completedRequestId)
                    .orElseThrow(() -> new ApiException(
                            HttpStatus.NOT_FOUND,
                            ErrorCode.PAYMENT_NOT_FOUND.code(),
                            "Wallet deposit request not found"));
            request.setCheckoutRequestId(completedResult.checkoutRequestId());
            request.setMerchantRequestId(completedResult.merchantRequestId());
            repository.saveAndFlush(request);
            entityRefresher.refresh(request);
        });

        return new DepositInitiation(
                result.checkoutRequestId(),
                result.merchantRequestId(),
                normalizedAmount,
                result.responseCode());
    }

    /** Verifies the callback against the persisted request before crediting the wallet. */
    @Transactional
    public DepositCallbackResult processCallback(
            String checkoutRequestId,
            String accountReference,
            BigDecimal callbackAmount,
            boolean approved,
            String eventId) {
        if (checkoutRequestId == null || checkoutRequestId.isBlank()) {
            return DepositCallbackResult.failed("Callback does not identify a wallet deposit");
        }
        WalletDepositRequest request = repository.findByCheckoutRequestIdForUpdate(checkoutRequestId)
                .orElse(null);
        if (request == null) {
            return DepositCallbackResult.failed("Callback does not match a wallet deposit");
        }
        if (request.getStatus() != WalletDepositRequestStatus.PENDING) {
            return DepositCallbackResult.failed("Wallet deposit was already finalized");
        }

        String expectedReference = "WALLET-" + request.getOwnerId();
        if (!expectedReference.equalsIgnoreCase(accountReference)) {
            markFailed(request);
            return DepositCallbackResult.failed("Wallet deposit reference did not match the initiated deposit");
        }
        if (callbackAmount == null
                || callbackAmount.setScale(2, RoundingMode.HALF_UP).compareTo(request.getAmount()) != 0) {
            markFailed(request);
            return DepositCallbackResult.failed("Wallet deposit amount did not match the initiated deposit");
        }
        if (!approved) {
            markFailed(request);
            return DepositCallbackResult.failed("Deposit was not completed");
        }

        walletService.credit(request.getOwnerId(), request.getAmount(), eventId);
        request.setStatus(WalletDepositRequestStatus.SUCCESS);
        request.setProcessedAt(clock.instant());
        repository.saveAndFlush(request);
        entityRefresher.refresh(request);
        return DepositCallbackResult.success();
    }

    private void markFailed(Long requestId) {
        WalletDepositRequest request = repository.findById(requestId).orElse(null);
        if (request != null) {
            markFailed(request);
        }
    }

    private void markFailed(WalletDepositRequest request) {
        request.setStatus(WalletDepositRequestStatus.FAILED);
        request.setProcessedAt(clock.instant());
        repository.saveAndFlush(request);
        entityRefresher.refresh(request);
    }

    private static BigDecimal normalizeAmount(BigDecimal amount) {
        if (amount == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_FAILED.code(), "Deposit amount is required");
        }
        BigDecimal normalized = amount.setScale(2, RoundingMode.HALF_UP);
        if (normalized.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_FAILED.code(),
                    "Deposit amount must be positive");
        }
        return normalized;
    }

    public record DepositInitiation(
            String checkoutRequestId,
            String merchantRequestId,
            BigDecimal amount,
            String responseCode) {
    }

    public record DepositCallbackResult(boolean applied, String message) {

        static DepositCallbackResult success() {
            return new DepositCallbackResult(true, "Wallet deposit credited");
        }

        static DepositCallbackResult failed(String message) {
            return new DepositCallbackResult(false, message);
        }
    }
}
