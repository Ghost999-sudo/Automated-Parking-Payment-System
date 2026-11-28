package com.parking.ticket.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.parking.audit.service.AuditService;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.parkinglot.repository.ParkingLotRepository;
import com.parking.session.entity.ParkingSession;
import com.parking.session.entity.ParkingSessionStatus;
import com.parking.session.repository.ParkingSessionRepository;
import com.parking.ticket.dto.TicketResponse;
import com.parking.ticket.dto.TicketValidationResponse;
import com.parking.ticket.entity.TicketEvent;
import com.parking.ticket.entity.TicketEventType;
import com.parking.ticket.repository.TicketEventRepository;
import com.parking.vehicle.repository.VehicleRepository;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.ZoneId;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class TicketService {

    private static final int TOKEN_BYTES = 32;
    private static final int QR_SIZE = 320;
    private static final List<ParkingSessionStatus> OPEN_STATUSES =
            List.of(ParkingSessionStatus.ACTIVE, ParkingSessionStatus.AWAITING_PAYMENT);

    private final TicketEventRepository ticketEventRepository;
    private final ParkingSessionRepository sessionRepository;
    private final VehicleRepository vehicleRepository;
    private final ParkingLotRepository parkingLotRepository;
    private final AuditService auditService;
    private final Clock clock;
    private final ZoneId displayTimeZone;
    private final SecureRandom secureRandom = new SecureRandom();

    public TicketService(
            TicketEventRepository ticketEventRepository,
            ParkingSessionRepository sessionRepository,
            VehicleRepository vehicleRepository,
            ParkingLotRepository parkingLotRepository,
            AuditService auditService,
            Clock clock,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone) {
        this.ticketEventRepository = ticketEventRepository;
        this.sessionRepository = sessionRepository;
        this.vehicleRepository = vehicleRepository;
        this.parkingLotRepository = parkingLotRepository;
        this.auditService = auditService;
        this.clock = clock;
        this.displayTimeZone = displayTimeZone;
    }

    /** Returns a cryptographically secure, URL-safe token containing only opaque randomness. */
    public String generateToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public String hashToken(String token) {
        return sha256Hex(token);
    }

    /**
     * Replaces the ticket for an open session. The previous token stops working as soon
     * as the session's hash changes; the REISSUED event records the new token.
     */
    @Transactional
    public TicketResponse issue(Long sessionId, Long performedBy, TicketEventType eventType) {
        ParkingSession session = requireOpenSession(sessionId);

        String token = generateToken();
        String tokenHash = hashToken(token);
        session.setTicketTokenHash(tokenHash);
        sessionRepository.saveAndFlush(session);

        recordEvent(sessionId, performedBy, eventType, tokenHash);
        auditService.record(
                performedBy,
                eventType == TicketEventType.GENERATED ? "TICKET_GENERATED" : "TICKET_REISSUED",
                "PARKING_SESSION",
                sessionId,
                Map.of("eventType", eventType.name()),
                null);

        return TicketResponse.of(
                sessionId, token, qrDataUri(token), eventType, clock.instant(), displayTimeZone);
    }

    /** Event type depends on whether the session already carries a token. */
    @Transactional
    public TicketResponse generate(Long sessionId, Long performedBy) {
        ParkingSession session = requireOpenSession(sessionId);
        TicketEventType type = session.getTicketTokenHash() == null
                ? TicketEventType.GENERATED
                : TicketEventType.REISSUED;
        return issue(sessionId, performedBy, type);
    }

    /** Clears the current ticket. The invalidated token is named in the audit log. */
    @Transactional
    public void invalidate(Long sessionId, Long performedBy) {
        ParkingSession session = requireOpenSession(sessionId);
        String invalidatedHash = session.getTicketTokenHash();
        session.setTicketTokenHash(null);
        sessionRepository.saveAndFlush(session);

        String marker = invalidationMarker(sessionId);
        recordEvent(sessionId, performedBy, TicketEventType.INVALIDATED, marker);
        auditService.record(
                performedBy,
                "TICKET_INVALIDATED",
                "PARKING_SESSION",
                sessionId,
                Map.of("invalidatedTokenHash", invalidatedHash == null ? "" : invalidatedHash),
                null);
    }

    public TicketValidationResponse validate(String token) {
        if (token == null || token.isBlank()) {
            throw invalidTicket();
        }
        ParkingSession session = sessionRepository.findByTicketTokenHash(hashToken(token))
                .filter(candidate -> OPEN_STATUSES.contains(candidate.getStatus()))
                .orElseThrow(TicketService::invalidTicket);

        String plateNumber = vehicleRepository.findById(session.getVehicleId())
                .map(vehicle -> vehicle.getPlateNumber())
                .orElse(null);
        String lotName = parkingLotRepository.findById(session.getLotId())
                .map(lot -> lot.getLotName())
                .orElse(null);

        return TicketValidationResponse.of(
                session.getSessionId(),
                session.getStatus(),
                plateNumber,
                lotName,
                session.getEntryTime(),
                displayTimeZone);
    }

    /**
     * Records a ticket lifecycle event. Each token hash appears at most once in
     * ticket_events (enforced by a unique index), so invalidation uses a distinct marker.
     */
    @Transactional
    public void recordEvent(
            Long sessionId, Long performedBy, TicketEventType eventType, String tokenHash) {
        ticketEventRepository.save(new TicketEvent(sessionId, performedBy, eventType, tokenHash));
    }

    /** Unique marker for an INVALIDATED event; the invalidated token is named in the audit log. */
    public String invalidationMarker(Long sessionId) {
        return sha256Hex("INVALIDATED:" + sessionId + ":" + UUID.randomUUID());
    }

    public String qrDataUri(String token) {
        try {
            BitMatrix matrix = new QRCodeWriter().encode(token, BarcodeFormat.QR_CODE, QR_SIZE, QR_SIZE);
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", output);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(output.toByteArray());
        } catch (WriterException | IOException exception) {
            throw new ApiException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    ErrorCode.TICKET_GENERATION_FAILED.code(),
                    "Unable to generate the QR ticket");
        }
    }

    private ParkingSession requireOpenSession(Long sessionId) {
        ParkingSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, ErrorCode.SESSION_NOT_FOUND.code(), "Parking session not found"));
        if (!OPEN_STATUSES.contains(session.getStatus())) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    ErrorCode.INVALID_SESSION_STATUS.code(),
                    "Tickets can only be changed while a session is open");
        }
        return session;
    }

    private static ApiException invalidTicket() {
        return new ApiException(
                HttpStatus.BAD_REQUEST, ErrorCode.INVALID_TICKET.code(), "The QR ticket is invalid or expired");
    }

    private static String sha256Hex(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new ApiException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    ErrorCode.TICKET_GENERATION_FAILED.code(),
                    "SHA-256 is unavailable");
        }
    }
}
