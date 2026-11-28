package com.parking.session.service;

import com.parking.audit.service.AuditService;
import com.parking.auth.service.AuthenticatedUser;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.common.persistence.EntityRefresher;
import com.parking.parkinglot.entity.ParkingLot;
import com.parking.parkinglot.entity.ParkingLotStatus;
import com.parking.parkinglot.repository.ParkingLotRepository;
import com.parking.payment.entity.PaymentStatus;
import com.parking.payment.repository.PaymentRepository;
import com.parking.pricing.entity.PricingRule;
import com.parking.pricing.repository.PricingRuleRepository;
import com.parking.session.dto.CheckInRequest;
import com.parking.session.dto.CheckInResponse;
import com.parking.session.dto.CheckoutQuoteResponse;
import com.parking.session.dto.ParkingSessionResponse;
import com.parking.session.entity.ParkingSession;
import com.parking.session.entity.ParkingSessionStatus;
import com.parking.session.repository.ParkingSessionRepository;
import com.parking.ticket.entity.TicketEventType;
import com.parking.ticket.service.TicketService;
import com.parking.user.entity.UserRole;
import com.parking.vehicle.entity.Vehicle;
import com.parking.vehicle.repository.VehicleRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class SessionService {

    private static final List<ParkingSessionStatus> ACTIVE_STATUSES =
            List.of(ParkingSessionStatus.ACTIVE, ParkingSessionStatus.AWAITING_PAYMENT);
    private static final String CURRENCY = "KES";

    private final ParkingSessionRepository sessionRepository;
    private final VehicleRepository vehicleRepository;
    private final ParkingLotRepository parkingLotRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final TicketService ticketService;
    private final PaymentRepository paymentRepository;
    private final AuditService auditService;
    private final EntityRefresher entityRefresher;
    private final Clock clock;
    private final ZoneId displayTimeZone;

    public SessionService(
            ParkingSessionRepository sessionRepository,
            VehicleRepository vehicleRepository,
            ParkingLotRepository parkingLotRepository,
            PricingRuleRepository pricingRuleRepository,
            TicketService ticketService,
            PaymentRepository paymentRepository,
            AuditService auditService,
            EntityRefresher entityRefresher,
            Clock clock,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone) {
        this.sessionRepository = sessionRepository;
        this.vehicleRepository = vehicleRepository;
        this.parkingLotRepository = parkingLotRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.ticketService = ticketService;
        this.paymentRepository = paymentRepository;
        this.auditService = auditService;
        this.entityRefresher = entityRefresher;
        this.clock = clock;
        this.displayTimeZone = displayTimeZone;
    }

    @Transactional
    public CheckInResponse checkIn(
            CheckInRequest request, AuthenticatedUser principal, String ipAddress) {
        Vehicle vehicle = vehicleRepository.findById(request.vehicleId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.VEHICLE_NOT_FOUND.code(), "Vehicle not found"));

        // Lock the facility row so concurrent check-ins cannot exceed capacity.
        ParkingLot lot = parkingLotRepository.findByIdForUpdate(request.lotId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.PARKING_LOT_NOT_FOUND.code(), "Parking facility not found"));

        if (lot.getStatus() != ParkingLotStatus.ACTIVE) {
            throw new ApiException(
                    HttpStatus.CONFLICT, ErrorCode.PARKING_LOT_INACTIVE.code(), "Parking facility is not active");
        }

        long occupied = parkingLotRepository.countOccupiedSpaces(lot.getLotId());
        if (occupied >= lot.getTotalCapacity()) {
            throw new ApiException(
                    HttpStatus.CONFLICT, ErrorCode.PARKING_LOT_FULL.code(), "Parking facility is full");
        }

        if (sessionRepository.existsByVehicleIdAndLotIdAndStatusIn(
                vehicle.getVehicleId(), lot.getLotId(), ACTIVE_STATUSES)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    ErrorCode.ACTIVE_SESSION_EXISTS.code(),
                    "This vehicle already has an active session at this facility");
        }

        Instant now = clock.instant();
        PricingRule rule = pricingRuleRepository
                .findApplicableRules(lot.getLotId(), vehicle.getVehicleType(), now)
                .stream()
                .findFirst()
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNPROCESSABLE_ENTITY,
                        ErrorCode.NO_PRICING_RULE.code(),
                        "No active pricing rule applies to this vehicle category at this facility"));

        String token = ticketService.generateToken();
        String tokenHash = ticketService.hashToken(token);

        ParkingSession session = new ParkingSession(
                vehicle.getVehicleId(),
                lot.getLotId(),
                principal.userId(),
                rule.getPricingRuleId(),
                tokenHash,
                now,
                rule.getHourlyRate(),
                rule.getGracePeriodMinutes(),
                rule.getBillingIncrementMinutes(),
                CURRENCY,
                ParkingSessionStatus.ACTIVE);

        ParkingSession saved = sessionRepository.saveAndFlush(session);
        entityRefresher.refresh(saved);

        ticketService.recordEvent(
                saved.getSessionId(), principal.userId(), TicketEventType.GENERATED, tokenHash);

        auditService.record(
                principal.userId(),
                "SESSION_CHECKED_IN",
                "PARKING_SESSION",
                saved.getSessionId(),
                Map.of(
                        "vehicleId", saved.getVehicleId(),
                        "lotId", saved.getLotId(),
                        "pricingRuleId", rule.getPricingRuleId()),
                ipAddress);

        return new CheckInResponse(
                toResponse(saved),
                token,
                ticketService.qrDataUri(token));
    }

    public Page<ParkingSessionResponse> findActive(AuthenticatedUser principal, Pageable pageable) {
        Page<ParkingSession> sessions = principal.role() == UserRole.OWNER
                ? sessionRepository.findByStatusInAndVehicleOwnerId(
                        ACTIVE_STATUSES, principal.userId(), pageable)
                : sessionRepository.findByStatusIn(ACTIVE_STATUSES, pageable);
        return sessions.map(this::toResponse);
    }

    public ParkingSessionResponse findById(Long sessionId, AuthenticatedUser principal) {
        ParkingSession session = requireSession(sessionId);
        ensureOwnerMayAccess(session.getVehicleId(), principal);
        return toResponse(session);
    }

    public Page<ParkingSessionResponse> findByVehicleId(
            Long vehicleId, AuthenticatedUser principal, Pageable pageable) {
        vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.VEHICLE_NOT_FOUND.code(), "Vehicle not found"));
        ensureOwnerMayAccess(vehicleId, principal);

        return sessionRepository.findByVehicleId(vehicleId, pageable).map(this::toResponse);
    }

    @Transactional
    public CheckoutQuoteResponse checkoutQuote(
            Long sessionId, Long actorId, String ipAddress) {
        ParkingSession session = requireSessionForUpdate(sessionId);
        if (session.getStatus() != ParkingSessionStatus.ACTIVE
                && session.getStatus() != ParkingSessionStatus.AWAITING_PAYMENT) {
            throw invalidStatus();
        }

        Instant quotedAt = clock.instant();
        FeeBreakdown breakdown = calculateFee(session, quotedAt);

        BigDecimal fee = breakdown.fee();

        session.setCalculatedFee(fee);
        session.setStatus(ParkingSessionStatus.AWAITING_PAYMENT);

        ParkingSession saved = sessionRepository.saveAndFlush(session);
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "CHECKOUT_QUOTED",
                "PARKING_SESSION",
                saved.getSessionId(),
                Map.of("quotedFee", fee, "billableUnits", breakdown.billableUnits()),
                ipAddress);

        return CheckoutQuoteResponse.of(
                saved.getSessionId(),
                quotedAt,
                saved.getEntryTime(),
                breakdown.totalMinutes(),
                breakdown.gracePeriodMinutes(),
                breakdown.billableMinutes(),
                breakdown.billingIncrementMinutes(),
                breakdown.billableUnits(),
                saved.getHourlyRateSnapshot(),
                fee,
                saved.getCurrency(),
                saved.getStatus(),
                displayTimeZone);
    }

    /** Completes a session only after verified successful payments cover the quoted fee. */
    @Transactional
    public ParkingSessionResponse complete(Long sessionId, Long actorId, String ipAddress) {
        ParkingSession session = requireSessionForUpdate(sessionId);
        if (session.getStatus() != ParkingSessionStatus.AWAITING_PAYMENT
                || session.getCalculatedFee() == null) {
            throw invalidStatus();
        }

        BigDecimal paid = paymentRepository
                .findAmountsBySessionIdAndStatus(sessionId, PaymentStatus.SUCCESS)
                .stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (paid.compareTo(session.getCalculatedFee()) < 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    ErrorCode.PAYMENT_REQUIRED.code(),
                    "A successful payment covering the quoted fee is required before checkout");
        }

        session.setExitTime(clock.instant());
        session.setStatus(ParkingSessionStatus.COMPLETED);

        ParkingSession saved = sessionRepository.saveAndFlush(session);
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "SESSION_COMPLETED",
                "PARKING_SESSION",
                saved.getSessionId(),
                Map.of("fee", saved.getCalculatedFee()),
                ipAddress);
        return toResponse(saved);
    }

    /** Read-only estimate for an owning OWNER; it never changes the session status. */
    public CheckoutQuoteResponse estimate(Long sessionId, AuthenticatedUser principal) {
        ParkingSession session = requireSession(sessionId);
        ensureOwnerMayAccess(session.getVehicleId(), principal);
        if (session.getStatus() != ParkingSessionStatus.ACTIVE
                && session.getStatus() != ParkingSessionStatus.AWAITING_PAYMENT) {
            throw invalidStatus();
        }

        Instant estimatedAt = clock.instant();
        FeeBreakdown breakdown = calculateFee(session, estimatedAt);
        return CheckoutQuoteResponse.of(
                session.getSessionId(),
                estimatedAt,
                session.getEntryTime(),
                breakdown.totalMinutes(),
                breakdown.gracePeriodMinutes(),
                breakdown.billableMinutes(),
                breakdown.billingIncrementMinutes(),
                breakdown.billableUnits(),
                session.getHourlyRateSnapshot(),
                breakdown.fee(),
                session.getCurrency(),
                session.getStatus(),
                displayTimeZone);
    }

    private FeeBreakdown calculateFee(ParkingSession session, Instant at) {
        long totalMinutes = Math.max(0, Duration.between(session.getEntryTime(), at).toMinutes());
        long gracePeriod = session.getGracePeriodSnapshot();
        long billableMinutes = Math.max(0, totalMinutes - gracePeriod);
        int increment = session.getBillingIncrementSnapshot();
        long billableUnits = billableMinutes == 0
                ? 0
                : (billableMinutes + increment - 1) / increment;

        BigDecimal fee = session.getHourlyRateSnapshot()
                .multiply(BigDecimal.valueOf(billableUnits))
                .multiply(BigDecimal.valueOf(increment))
                .divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);
        return new FeeBreakdown(
                totalMinutes,
                gracePeriod,
                billableMinutes,
                increment,
                billableUnits,
                fee);
    }

    private record FeeBreakdown(
            long totalMinutes,
            long gracePeriodMinutes,
            long billableMinutes,
            long billingIncrementMinutes,
            long billableUnits,
            BigDecimal fee) {}

    private ParkingSession requireSession(Long sessionId) {
        return sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.SESSION_NOT_FOUND.code(), "Parking session not found"));
    }

    private ParkingSession requireSessionForUpdate(Long sessionId) {
        return sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.SESSION_NOT_FOUND.code(), "Parking session not found"));
    }

    private static ApiException invalidStatus() {
        return new ApiException(
                HttpStatus.CONFLICT,
                ErrorCode.INVALID_SESSION_STATUS.code(),
                "The parking session is not in a valid state for this operation");
    }

    private void ensureOwnerMayAccess(Long vehicleId, AuthenticatedUser principal) {
        if (principal.role() != UserRole.OWNER) {
            return;
        }
        Vehicle vehicle = vehicleRepository.findById(vehicleId).orElse(null);
        if (vehicle == null || !principal.userId().equals(vehicle.getOwnerId())) {
            throw new ApiException(
                    HttpStatus.NOT_FOUND, ErrorCode.SESSION_NOT_FOUND.code(), "Parking session not found");
        }
    }

    private ParkingSessionResponse toResponse(ParkingSession session) {
        String plateNumber = vehicleRepository.findById(session.getVehicleId())
                .map(Vehicle::getPlateNumber)
                .orElse(null);
        String lotName = parkingLotRepository.findById(session.getLotId())
                .map(ParkingLot::getLotName)
                .orElse(null);
        return ParkingSessionResponse.from(session, plateNumber, lotName, displayTimeZone);
    }
}
