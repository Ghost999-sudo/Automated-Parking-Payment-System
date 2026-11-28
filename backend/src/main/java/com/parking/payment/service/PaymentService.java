package com.parking.payment.service;

import com.parking.audit.service.AuditService;
import com.parking.auth.service.AuthenticatedUser;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.common.persistence.EntityRefresher;
import com.parking.payment.dto.CallbackResponse;
import com.parking.payment.dto.InitiatePaymentRequest;
import com.parking.payment.dto.NormalizedCallback;
import com.parking.payment.dto.PaymentResponse;
import com.parking.payment.dto.RecordCashPaymentRequest;
import com.parking.payment.exception.PaymentInitiationFailedException;
import com.parking.payment.entity.Payment;
import com.parking.payment.entity.PaymentMethod;
import com.parking.payment.entity.PaymentStatus;
import com.parking.payment.mpesa.MpesaGateway;
import com.parking.payment.repository.PaymentRepository;
import com.parking.session.entity.ParkingSession;
import com.parking.session.entity.ParkingSessionStatus;
import com.parking.session.repository.ParkingSessionRepository;
import com.parking.user.entity.UserRole;
import com.parking.vehicle.entity.Vehicle;
import com.parking.vehicle.repository.VehicleRepository;
import com.parking.wallet.service.WalletService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
@Transactional(readOnly = true)
public class PaymentService {

    private static final String CURRENCY = "KES";
    private static final String PROVIDER = "MPESA";

    private final PaymentRepository paymentRepository;
    private final PaymentCallbackService callbackService;
    private final ParkingSessionRepository sessionRepository;
    private final VehicleRepository vehicleRepository;
    private final WalletService walletService;
    private final MpesaGateway mpesaGateway;
    private final AuditService auditService;
    private final EntityRefresher entityRefresher;
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final ZoneId displayTimeZone;
    private final String callbackSecret;
    private final TransactionTemplate shortTransaction;

    public PaymentService(
            PaymentRepository paymentRepository,
            PaymentCallbackService callbackService,
            ParkingSessionRepository sessionRepository,
            VehicleRepository vehicleRepository,
            WalletService walletService,
            MpesaGateway mpesaGateway,
            AuditService auditService,
            EntityRefresher entityRefresher,
            ObjectMapper objectMapper,
            Clock clock,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone,
            @Value("${parking.mpesa.callback-secret:}") String callbackSecret,
            PlatformTransactionManager transactionManager) {
        this.paymentRepository = paymentRepository;
        this.callbackService = callbackService;
        this.sessionRepository = sessionRepository;
        this.vehicleRepository = vehicleRepository;
        this.walletService = walletService;
        this.mpesaGateway = mpesaGateway;
        this.auditService = auditService;
        this.entityRefresher = entityRefresher;
        this.objectMapper = objectMapper;
        this.clock = clock;
        this.displayTimeZone = displayTimeZone;
        this.callbackSecret = callbackSecret;
        this.shortTransaction = new TransactionTemplate(transactionManager);
        this.shortTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public Page<PaymentResponse> findAll(
            AuthenticatedUser principal,
            Long sessionId,
            PaymentStatus status,
            Pageable pageable) {
        Long ownerId = principal.role() == UserRole.OWNER ? principal.userId() : null;
        return paymentRepository.findByFilters(ownerId, sessionId, status, pageable)
                .map(payment -> PaymentResponse.from(payment, clock, displayTimeZone));
    }

    public PaymentResponse findById(Long paymentId, AuthenticatedUser principal) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.PAYMENT_NOT_FOUND.code(), "Payment not found"));
        ensureMayView(payment, principal);
        return PaymentResponse.from(payment, clock, displayTimeZone);
    }

    /**
     * Initiates an M-Pesa STK push. Provider rejection, timeout and malformed responses are
     * preserved as FAILED payments and returned as a 502, never as a successful initiation.
     */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public PaymentResponse initiateMpesa(
            InitiatePaymentRequest request,
            AuthenticatedUser principal,
            String ipAddress,
            String clientIdempotencyKey) {
        String idempotencyKey = resolveIdempotencyKey(clientIdempotencyKey);
        Payment replay = paymentRepository.findByIdempotencyKey(idempotencyKey).orElse(null);
        if (replay != null) {
            return replayInitiation(replay, request, principal);
        }

        PaymentInitiation initiation;
        try {
            initiation = shortTransaction.execute(status -> {
                ParkingSession session = sessionForPayment(request.sessionId(), principal);
                BigDecimal amount = resolveAmount(request.amount(), session);
                if (request.phoneNumber() == null || request.phoneNumber().isBlank()) {
                    throw new ApiException(
                            HttpStatus.BAD_REQUEST,
                            ErrorCode.VALIDATION_FAILED.code(),
                            "Phone number is required");
                }
                Payment payment = saveNewPayment(
                        session,
                        principal.userId(),
                        amount,
                        PaymentMethod.MPESA,
                        idempotencyKey,
                        null,
                        null);
                return new PaymentInitiation(
                        payment.getPaymentId(), session.getSessionId(), amount);
            });
        } catch (DataIntegrityViolationException duplicate) {
            Payment existing = paymentRepository.findByIdempotencyKey(idempotencyKey).orElseThrow();
            return replayInitiation(existing, request, principal);
        }

        MpesaGateway.StkPushResult result;
        try {
            result = mpesaGateway.stkPush(
                    request.phoneNumber(),
                    initiation.amount(),
                    "PAY" + initiation.sessionId(),
                    "Parking payment",
                    idempotencyKey);
        } catch (RuntimeException exception) {
            failInitiation(initiation.paymentId(), null, principal.userId(), ipAddress);
            throw new PaymentInitiationFailedException(exception.getMessage());
        }

        String checkoutReference = result == null ? null : result.checkoutRequestId();
        boolean accepted = result != null
                && "0".equals(result.responseCode())
                && checkoutReference != null
                && !checkoutReference.isBlank();
        if (!accepted) {
            failInitiation(initiation.paymentId(), checkoutReference, principal.userId(), ipAddress);
            String detail = result == null ? "empty provider response" : result.responseDescription();
            throw new PaymentInitiationFailedException(detail);
        }

        Payment payment = shortTransaction.execute(status -> {
            Payment pending = requirePayment(initiation.paymentId());
            pending.setProviderReference(checkoutReference);
            pending.setPaymentStatus(PaymentStatus.PENDING);
            save(pending);
            audit(principal.userId(), "PAYMENT_INITIATED", pending, ipAddress);
            return pending;
        });
        return PaymentResponse.from(payment, clock, displayTimeZone);
    }

    private PaymentResponse replayInitiation(
            Payment existing, InitiatePaymentRequest request, AuthenticatedUser principal) {
        BigDecimal requestedAmount = resolveAmount(request.amount(), requireSession(request.sessionId()));
        if (!existing.getSessionId().equals(request.sessionId())
                || !principal.userId().equals(existing.getInitiatedBy())
                || existing.getAmount().compareTo(requestedAmount) != 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    ErrorCode.PAYMENT_IDEMPOTENCY_CONFLICT.code(),
                    "Idempotency key was used with a different payment request");
        }
        if (existing.getPaymentStatus() == PaymentStatus.FAILED) {
            throw new PaymentInitiationFailedException("Previous payment initiation failed");
        }
        return PaymentResponse.from(existing, clock, displayTimeZone);
    }

    private static String resolveIdempotencyKey(String clientKey) {
        if (clientKey == null || clientKey.isBlank()) {
            return "MP-" + UUID.randomUUID();
        }
        String key = clientKey.trim();
        if (key.length() > 100 || !key.matches("[A-Za-z0-9._-]+")) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_FAILED.code(),
                    "Idempotency-Key must contain only letters, digits, '.', '_' or '-' and be at most 100 characters");
        }
        return "CLI-" + key;
    }

    private void failInitiation(
            Long paymentId, String providerReference, Long actorId, String ipAddress) {
        shortTransaction.executeWithoutResult(status -> {
            Payment payment = requirePayment(paymentId);
            if (providerReference != null && !providerReference.isBlank()) {
                payment.setProviderReference(providerReference);
            }
            payment.setPaymentStatus(PaymentStatus.FAILED);
            save(payment);
            audit(actorId, "PAYMENT_FAILED", payment, ipAddress);
        });
    }

    private Payment requirePayment(Long paymentId) {
        return paymentRepository.findById(paymentId).orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND.code(), "Payment attempt not found"));
    }

    private record PaymentInitiation(Long paymentId, Long sessionId, BigDecimal amount) {
    }

    /** Pays a parking session from the owner's wallet. Balance and ledger move atomically. */
    @Transactional
    public PaymentResponse payByWallet(
            InitiatePaymentRequest request, AuthenticatedUser principal, String ipAddress) {
        if (principal.role() != UserRole.OWNER) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN.code(),
                    "Only the vehicle owner can pay from a wallet");
        }
        ParkingSession session = sessionForPayment(request.sessionId(), principal);
        requireOwnedSession(session, principal);
        BigDecimal amount = resolveAmount(request.amount(), session);

        // An owner without a wallet has a zero balance, not a missing resource.
        walletService.getOrCreate(principal.userId());
        Payment payment = saveNewPayment(
                session,
                principal.userId(),
                amount,
                PaymentMethod.WALLET,
                "WAL-" + UUID.randomUUID(),
                null,
                null);
        walletService.debitForPayment(principal.userId(), amount, payment.getPaymentId());
        payment.setPaymentStatus(PaymentStatus.SUCCESS);
        payment.setPaidAt(clock.instant());
        save(payment);
        audit(principal.userId(), "PAYMENT_SUCCESS", payment, ipAddress);
        return PaymentResponse.from(payment, clock, displayTimeZone);
    }

    /** Records an attendant-administered cash payment. */
    @Transactional
    public PaymentResponse recordCash(
            RecordCashPaymentRequest request, AuthenticatedUser principal, String ipAddress) {
        if (principal.role() == UserRole.OWNER) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN.code(),
                    "Only authorized staff can record cash payments");
        }
        ParkingSession session = sessionForPayment(request.sessionId(), principal);
        BigDecimal amount = resolveAmount(request.amount(), session);

        Payment payment = saveNewPayment(
                session,
                principal.userId(),
                amount,
                PaymentMethod.CASH,
                "CSH-" + UUID.randomUUID(),
                "CASH-" + UUID.randomUUID(),
                clock.instant());
        payment.setPaymentStatus(PaymentStatus.SUCCESS);
        save(payment);
        audit(principal.userId(), "PAYMENT_SUCCESS", payment, ipAddress);
        return PaymentResponse.from(payment, clock, displayTimeZone);
    }

    /**
     * Provider callback. The shared secret is mandatory. Each provider event is reserved
     * before any financial mutation; duplicate events return the original outcome.
     */
    @Transactional
    public CallbackResponse handleCallback(JsonNode payload, String providedSecret) {
        verifySecret(providedSecret);
        NormalizedCallback callback = normalize(payload);
        String eventId = resolveEventId(callback);
        String serializedPayload = serializePayload(payload);

        PaymentCallbackService.CallbackReservation reservation;
        try {
            reservation = callbackService.reserve(eventId, callback, serializedPayload);
        } catch (DataIntegrityViolationException | PessimisticLockingFailureException duplicate) {
            return callbackService.duplicateByEvent(eventId);
        }

        if (!reservation.processable()) {
            return callbackService.duplicate(reservation.callbackId());
        }

        try {
            return callbackService.process(reservation.callbackId(), callback, eventId);
        } catch (RuntimeException unexpected) {
            callbackService.markFailed(reservation.callbackId());
            throw unexpected;
        }
    }

    private void verifySecret(String providedSecret) {
        if (callbackSecret.isBlank() || providedSecret == null) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED, ErrorCode.INVALID_CALLBACK.code(), "Callback secret is required");
        }
        boolean matches = MessageDigest.isEqual(
                callbackSecret.getBytes(StandardCharsets.UTF_8),
                providedSecret.getBytes(StandardCharsets.UTF_8));
        if (!matches) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED, ErrorCode.INVALID_CALLBACK.code(), "Callback secret is invalid");
        }
    }

    private String resolveEventId(NormalizedCallback callback) {
        String fallback = callback.checkoutRequestId() == null && callback.resultCode() == null
                ? null
                : callback.checkoutRequestId() + ":" + callback.resultCode();
        String eventId = firstNonBlank(callback.providerEventId(), callback.receiptNumber(), fallback);
        if (eventId == null || eventId.isBlank()) {
            throw invalidCallback("Callback event id is required");
        }
        return eventId;
    }

    private String serializePayload(JsonNode payload) {
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (Exception exception) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.INVALID_CALLBACK.code(),
                    "Callback payload is not valid JSON");
        }
    }

    private NormalizedCallback normalize(JsonNode payload) {
        if (payload == null || payload.isNull()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, ErrorCode.INVALID_CALLBACK.code(), "Callback payload is required");
        }
        JsonNode root = payload.has("Body") ? payload.path("Body").path("stkCallback") : payload;
        if (root.isMissingNode() || root.isNull()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, ErrorCode.INVALID_CALLBACK.code(), "Callback payload is malformed");
        }

        String checkoutRequestId = firstNonBlank(
                text(root, "checkoutRequestId", "CheckoutRequestID"),
                text(root, "CheckoutRequestID"));
        String merchantRequestId = firstNonBlank(
                text(root, "merchantRequestId", "MerchantRequestID"),
                text(root, "MerchantRequestID"));
        String resultCode = firstNonBlank(text(root, "resultCode", "ResultCode"));
        String resultDescription = firstNonBlank(text(root, "resultDesc", "ResultDesc"));
        String accountReference = firstNonBlank(text(root, "accountReference", "AccountReference"));
        String eventId = firstNonBlank(text(root, "providerEventId", "provider_event_id"));
        String receipt = firstNonBlank(text(root, "mpesaReceiptNumber"));
        BigDecimal amount = decimal(root.get("amount"));

        JsonNode items = root.path("CallbackMetadata").path("Item");
        if (items.isArray()) {
            for (JsonNode item : items) {
                String name = item.path("Name").asText();
                if ("Amount".equals(name)) {
                    amount = decimal(item.path("Value"));
                } else if ("MpesaReceiptNumber".equals(name)) {
                    receipt = item.path("Value").asText();
                }
            }
        }
        return new NormalizedCallback(
                PROVIDER,
                eventId,
                checkoutRequestId,
                merchantRequestId,
                resultCode,
                resultDescription,
                amount,
                accountReference,
                receipt);
    }

    private ParkingSession requireSession(Long sessionId) {
        return sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.SESSION_NOT_FOUND.code(), "Parking session not found"));
    }

    private ParkingSession sessionForPayment(Long sessionId, AuthenticatedUser principal) {
        ParkingSession session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.SESSION_NOT_FOUND.code(), "Parking session not found"));
        if (session.getStatus() != ParkingSessionStatus.AWAITING_PAYMENT
                || session.getCalculatedFee() == null) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    ErrorCode.INVALID_SESSION_STATUS.code(),
                    "A checkout quotation is required before payment");
        }
        if (principal.role() == UserRole.OWNER) {
            requireOwnedSession(session, principal);
        }
        return session;
    }

    private void requireOwnedSession(ParkingSession session, AuthenticatedUser principal) {
        Vehicle vehicle = vehicleRepository.findById(session.getVehicleId()).orElse(null);
        if (vehicle == null || !principal.userId().equals(vehicle.getOwnerId())) {
            throw new ApiException(
                    HttpStatus.NOT_FOUND, ErrorCode.SESSION_NOT_FOUND.code(), "Parking session not found");
        }
    }

    private void ensureMayView(Payment payment, AuthenticatedUser principal) {
        if (principal.role() != UserRole.OWNER) {
            return;
        }
        ParkingSession session = sessionRepository.findById(payment.getSessionId()).orElse(null);
        Vehicle vehicle = session == null ? null : vehicleRepository.findById(session.getVehicleId()).orElse(null);
        if (vehicle == null || !principal.userId().equals(vehicle.getOwnerId())) {
            throw new ApiException(
                    HttpStatus.NOT_FOUND, ErrorCode.PAYMENT_NOT_FOUND.code(), "Payment not found");
        }
    }

    private BigDecimal resolveAmount(BigDecimal requested, ParkingSession session) {
        BigDecimal paid = paymentRepository
                .findAmountsBySessionIdAndStatus(session.getSessionId(), PaymentStatus.SUCCESS)
                .stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remaining = session.getCalculatedFee()
                .subtract(paid)
                .setScale(2, RoundingMode.HALF_UP);
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    ErrorCode.PAYMENT_AMOUNT_EXCEEDS_DUE.code(),
                    "This session is already fully paid");
        }
        BigDecimal amount = requested == null ? remaining : requested.setScale(2, RoundingMode.HALF_UP);
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_FAILED.code(), "Payment amount must be positive");
        }
        if (amount.compareTo(remaining) > 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    ErrorCode.PAYMENT_AMOUNT_EXCEEDS_DUE.code(),
                    "Payment amount exceeds the outstanding balance");
        }
        return amount;
    }

    private Payment saveNewPayment(
            ParkingSession session,
            Long actorId,
            BigDecimal amount,
            PaymentMethod method,
            String idempotencyKey,
            String providerReference,
            Instant paidAt) {
        Payment payment = new Payment(
                session.getSessionId(),
                actorId,
                amount,
                session.getCurrency() == null ? CURRENCY : session.getCurrency(),
                method,
                PaymentStatus.INITIATED,
                idempotencyKey,
                providerReference,
                paidAt);
        Payment saved = paymentRepository.saveAndFlush(payment);
        entityRefresher.refresh(saved);
        return saved;
    }

    private void save(Payment payment) {
        paymentRepository.saveAndFlush(payment);
        entityRefresher.refresh(payment);
    }

    private void audit(Long actorId, String action, Payment payment, String ipAddress) {
        auditService.record(
                actorId,
                action,
                "PAYMENT",
                payment.getPaymentId(),
                Map.of(
                        "sessionId", payment.getSessionId(),
                        "amount", payment.getAmount(),
                        "method", payment.getPaymentMethod().name(),
                        "status", payment.getPaymentStatus().name()),
                ipAddress);
    }

    private static ApiException invalidCallback(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, ErrorCode.INVALID_CALLBACK.code(), message);
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return null;
    }

    private static String text(JsonNode node, String... names) {
        for (String name : names) {
            JsonNode value = node.get(name);
            if (value != null && value.isValueNode()) {
                String text = value.asText();
                if (!text.isBlank()) {
                    return text;
                }
            }
        }
        return null;
    }

    private static BigDecimal decimal(JsonNode node) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (node.isNumber()) {
            return node.decimalValue();
        }
        if (node.isTextual()) {
            try {
                return new BigDecimal(node.asText().trim());
            } catch (NumberFormatException exception) {
                return null;
            }
        }
        return null;
    }

}
