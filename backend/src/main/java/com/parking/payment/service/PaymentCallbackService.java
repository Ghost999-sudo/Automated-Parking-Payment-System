package com.parking.payment.service;

import com.parking.audit.service.AuditService;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.common.persistence.EntityRefresher;
import com.parking.payment.dto.CallbackResponse;
import com.parking.payment.dto.NormalizedCallback;
import com.parking.payment.entity.CallbackProcessingStatus;
import com.parking.payment.entity.Payment;
import com.parking.payment.entity.PaymentCallback;
import com.parking.payment.entity.PaymentStatus;
import com.parking.payment.repository.PaymentCallbackRepository;
import com.parking.payment.repository.PaymentRepository;
import com.parking.session.entity.ParkingSession;
import com.parking.session.repository.ParkingSessionRepository;
import com.parking.wallet.service.WalletDepositService;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Reserves and processes provider callbacks without mutating money before reservation. */
@Service
public class PaymentCallbackService {

    private static final String PROVIDER = "MPESA";

    private final PaymentCallbackRepository callbackRepository;
    private final PaymentRepository paymentRepository;
    private final ParkingSessionRepository sessionRepository;
    private final WalletDepositService walletDepositService;
    private final AuditService auditService;
    private final EntityRefresher entityRefresher;
    private final Clock clock;

    public PaymentCallbackService(
            PaymentCallbackRepository callbackRepository,
            PaymentRepository paymentRepository,
            ParkingSessionRepository sessionRepository,
            WalletDepositService walletDepositService,
            AuditService auditService,
            EntityRefresher entityRefresher,
            Clock clock) {
        this.callbackRepository = callbackRepository;
        this.paymentRepository = paymentRepository;
        this.sessionRepository = sessionRepository;
        this.walletDepositService = walletDepositService;
        this.auditService = auditService;
        this.entityRefresher = entityRefresher;
        this.clock = clock;
    }

    /** Inserts the unique provider event row before any financial mutation. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public CallbackReservation reserve(String eventId, NormalizedCallback callback, String serializedPayload) {
        Optional<PaymentCallback> existing = callbackRepository
                .findByProviderNameAndProviderEventIdForUpdate(PROVIDER, eventId);
        if (existing.isPresent()) {
            boolean processable = existing.get().getProcessingStatus() == CallbackProcessingStatus.RECEIVED;
            return new CallbackReservation(existing.get().getCallbackId(), processable);
        }

        PaymentCallback record = new PaymentCallback(
                null,
                PROVIDER,
                eventId,
                callback.merchantRequestId(),
                callback.checkoutRequestId(),
                serializedPayload,
                CallbackProcessingStatus.RECEIVED,
                null);
        PaymentCallback saved = callbackRepository.saveAndFlush(record);
        entityRefresher.refresh(saved);
        return new CallbackReservation(saved.getCallbackId(), true);
    }

    /** Returns the outcome of an already processed event, including concurrent duplicates. */
    public CallbackResponse duplicate(Long callbackId) {
        PaymentCallback callback = callbackRepository.findById(callbackId)
                .orElseThrow(() -> invalidCallback("Duplicate callback could not be resolved"));
        return duplicateResponse(callback);
    }

    public CallbackResponse duplicateByEvent(String eventId) {
        PaymentCallback callback = callbackRepository
                .findByProviderNameAndProviderEventId(PROVIDER, eventId)
                .orElseThrow(() -> invalidCallback("Duplicate callback could not be resolved"));
        return duplicateResponse(callback);
    }

    @Transactional
    public CallbackResponse process(Long callbackId, NormalizedCallback callback, String eventId) {
        PaymentCallback callbackRow = callbackRepository.findByIdForUpdate(callbackId)
                .orElseThrow(() -> invalidCallback("Callback reservation was not found"));
        if (callbackRow.getProcessingStatus() != CallbackProcessingStatus.RECEIVED) {
            return duplicateResponse(callbackRow);
        }

        boolean approved = "0".equals(callback.resultCode());
        Long linkedPaymentId = null;
        CallbackProcessingStatus processingStatus = CallbackProcessingStatus.PROCESSED;
        String message = "Callback processed";
        boolean overpaymentReconciled = false;

        try {
            if (callback.checkoutRequestId() != null) {
                Payment payment = paymentRepository
                        .findByProviderReferenceForUpdate(callback.checkoutRequestId())
                        .orElse(null);
                if (payment != null) {
                    linkedPaymentId = payment.getPaymentId();
                    String providerReceipt = callback.receiptNumber();
                    if (providerReceipt != null && !providerReceipt.isBlank()
                            && (payment.getProviderReceipt() == null
                                    || payment.getProviderReceipt().isBlank())) {
                        String receipt = providerReceipt.trim();
                        payment.setProviderReceipt(
                                receipt.length() > 100 ? receipt.substring(0, 100) : receipt);
                    }
                    if (isTerminal(payment.getPaymentStatus())) {
                        message = "Payment is already in a final state";
                    } else {
                        boolean amountMatches = callback.amount() != null
                                && callback.amount().compareTo(payment.getAmount()) == 0;
                        ParkingSession session = sessionRepository
                                .findByIdForUpdate(payment.getSessionId())
                                .orElse(null);
                        BigDecimal alreadyPaid = paymentRepository
                                .findAmountsBySessionIdAndStatus(
                                        payment.getSessionId(), PaymentStatus.SUCCESS)
                                .stream()
                                .reduce(BigDecimal.ZERO, BigDecimal::add);
                        boolean withinFee = session != null
                                && session.getCalculatedFee() != null
                                && alreadyPaid.add(payment.getAmount())
                                        .compareTo(session.getCalculatedFee()) <= 0;

                        if (approved && amountMatches && withinFee) {
                            payment.setPaymentStatus(PaymentStatus.SUCCESS);
                            payment.setPaidAt(clock.instant());
                        } else {
                            payment.setPaymentStatus(PaymentStatus.FAILED);
                            if (!approved) {
                                message = "Provider reported an unsuccessful transaction";
                            } else if (!amountMatches) {
                                message = "Callback amount did not match the payment attempt";
                            } else {
                                message = "Overpayment reconciled; no credit applied";
                                overpaymentReconciled = true;
                            }
                        }
                        save(payment);
                    }
                }
            }

            if (processingStatus == CallbackProcessingStatus.PROCESSED && linkedPaymentId == null) {
                WalletDepositService.DepositCallbackResult result = walletDepositService.processCallback(
                        callback.checkoutRequestId(),
                        callback.accountReference(),
                        callback.amount(),
                        approved,
                        eventId);
                if (!result.applied()) {
                    processingStatus = CallbackProcessingStatus.FAILED;
                    message = result.message();
                }
            }
        } catch (ApiException exception) {
            processingStatus = CallbackProcessingStatus.FAILED;
            message = exception.getMessage();
        }

        callbackRow.setPaymentId(linkedPaymentId);
        callbackRow.setProcessingStatus(processingStatus);
        callbackRow.setProcessedAt(clock.instant());
        callbackRepository.saveAndFlush(callbackRow);
        entityRefresher.refresh(callbackRow);

        if (linkedPaymentId != null && processingStatus == CallbackProcessingStatus.PROCESSED) {
            audit(linkedPaymentId, callback, eventId);
            if (overpaymentReconciled) {
                auditService.recordSystem(
                        "PAYMENT_OVERPAYMENT_RECONCILED",
                        "PAYMENT",
                        linkedPaymentId,
                        Map.of(
                                "provider", callback.provider(),
                                "providerEventId", eventId,
                                "amount", callback.amount() == null
                                        ? "unknown" : callback.amount().toPlainString(),
                                "result", "FAILED_NO_CREDIT"),
                        "MPESA_CALLBACK");
            }
        }
        return new CallbackResponse(true, processingStatus.name(), linkedPaymentId, message);
    }

    /** Marks a reserved callback failed after an unexpected processing error. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markFailed(Long callbackId) {
        callbackRepository.findById(callbackId).ifPresent(callback -> {
            if (callback.getProcessingStatus() == CallbackProcessingStatus.RECEIVED) {
                callback.setProcessingStatus(CallbackProcessingStatus.FAILED);
                callback.setProcessedAt(clock.instant());
                callbackRepository.saveAndFlush(callback);
                entityRefresher.refresh(callback);
            }
        });
    }

    private void save(Payment payment) {
        paymentRepository.saveAndFlush(payment);
        entityRefresher.refresh(payment);
    }

    private void audit(Long paymentId, NormalizedCallback callback, String eventId) {
        auditService.recordSystem(
                "PAYMENT_CALLBACK",
                "PAYMENT",
                paymentId,
                Map.of(
                        "provider", callback.provider(),
                        "providerEventId", eventId,
                        "resultCode", callback.resultCode() == null ? "" : callback.resultCode(),
                        "amount", callback.amount() == null ? "unknown" : callback.amount().toPlainString()),
                "MPESA_CALLBACK");
    }

    private static boolean isTerminal(PaymentStatus status) {
        return status == PaymentStatus.SUCCESS
                || status == PaymentStatus.FAILED
                || status == PaymentStatus.REVERSED;
    }

    private static CallbackResponse duplicateResponse(PaymentCallback callback) {
        return new CallbackResponse(
                true,
                callback.getProcessingStatus().name(),
                callback.getPaymentId(),
                "Duplicate callback ignored");
    }

    private static ApiException invalidCallback(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, ErrorCode.INVALID_CALLBACK.code(), message);
    }

    public record CallbackReservation(Long callbackId, boolean processable) {
    }
}
