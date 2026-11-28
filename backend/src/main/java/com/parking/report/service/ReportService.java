package com.parking.report.service;

import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.parkinglot.entity.ParkingLot;
import com.parking.parkinglot.entity.ParkingLotStatus;
import com.parking.parkinglot.repository.ParkingLotRepository;
import com.parking.payment.dto.PaymentResponse;
import com.parking.payment.entity.Payment;
import com.parking.payment.entity.PaymentMethod;
import com.parking.payment.entity.PaymentStatus;
import com.parking.payment.repository.PaymentRepository;
import com.parking.report.dto.DashboardSummaryResponse;
import com.parking.report.dto.OccupancyLotResponse;
import com.parking.report.dto.OccupancyReportResponse;
import com.parking.report.dto.OutstandingPaymentResponse;
import com.parking.report.dto.PaymentReportResponse;
import com.parking.report.dto.RevenueBucket;
import com.parking.report.dto.RevenueReportResponse;
import com.parking.report.dto.SessionReportResponse;
import com.parking.session.dto.ParkingSessionResponse;
import com.parking.session.entity.ParkingSession;
import com.parking.session.entity.ParkingSessionStatus;
import com.parking.session.repository.ParkingSessionRepository;
import com.parking.vehicle.entity.Vehicle;
import com.parking.vehicle.entity.VehicleType;
import com.parking.vehicle.repository.VehicleRepository;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.IsoFields;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final List<ParkingSessionStatus> OPEN_STATUSES =
            List.of(ParkingSessionStatus.ACTIVE, ParkingSessionStatus.AWAITING_PAYMENT);

    private final VehicleRepository vehicleRepository;
    private final ParkingLotRepository parkingLotRepository;
    private final ParkingSessionRepository sessionRepository;
    private final PaymentRepository paymentRepository;
    private final Clock clock;
    private final ZoneId displayTimeZone;

    public ReportService(
            VehicleRepository vehicleRepository,
            ParkingLotRepository parkingLotRepository,
            ParkingSessionRepository sessionRepository,
            PaymentRepository paymentRepository,
            Clock clock,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone) {
        this.vehicleRepository = vehicleRepository;
        this.parkingLotRepository = parkingLotRepository;
        this.sessionRepository = sessionRepository;
        this.paymentRepository = paymentRepository;
        this.clock = clock;
        this.displayTimeZone = displayTimeZone;
    }

    public DashboardSummaryResponse dashboard() {
        Instant now = clock.instant();
        ZonedDateTime displayNow = now.atZone(displayTimeZone);
        long vehicles = vehicleRepository.count();
        List<ParkingLot> activeLots = parkingLotRepository.findByStatus(ParkingLotStatus.ACTIVE);
        long capacity = activeLots.stream()
                .mapToLong(lot -> lot.getTotalCapacity() == null ? 0 : lot.getTotalCapacity())
                .sum();
        long occupied = activeLots.stream()
                .mapToLong(lot -> parkingLotRepository.countOccupiedSpaces(lot.getLotId()))
                .sum();

        Map<Long, Vehicle> vehiclesById = vehiclesById();
        Map<Long, ParkingLot> lotsById = lotsById();

        return new DashboardSummaryResponse(
                vehicles,
                capacity,
                occupied,
                capacity - occupied,
                sessionRepository.countByStatusIn(OPEN_STATUSES),
                sessionRepository.countByStatus(ParkingSessionStatus.COMPLETED),
                revenueBetween(startOfDay(displayNow), now, null, null),
                revenueBetween(startOfWeek(displayNow), now, null, null),
                revenueBetween(startOfMonth(displayNow), now, null, null),
                revenueByMethod(successfulPaymentsBetween(startOfMonth(displayNow), now, null, null)),
                paymentRepository.findTop10ByOrderByCreatedAtDesc().stream()
                        .map(payment -> PaymentResponse.from(payment, clock, displayTimeZone))
                        .toList(),
                sessionRepository.findTop10ByOrderByEntryTimeDesc().stream()
                        .map(session -> toSessionResponse(session, vehiclesById, lotsById))
                        .toList(),
                displayNow);
    }

    public RevenueReportResponse revenue(
            Instant from,
            Instant to,
            String groupBy,
            Long lotId,
            PaymentMethod paymentMethod) {
        String grouping = groupBy == null ? "DAY" : groupBy.trim().toUpperCase(Locale.ROOT);
        if (!List.of("DAY", "WEEK", "MONTH").contains(grouping)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_FAILED.code(),
                    "groupBy must be DAY, WEEK or MONTH");
        }
        List<Payment> payments = successfulPaymentsBetween(from, to, sessionIdsForLot(lotId), paymentMethod);

        Function<ZonedDateTime, String> keyFor = switch (grouping) {
            case "WEEK" -> instant -> String.format(
                    Locale.ROOT,
                    "%d-W%02d",
                    instant.get(IsoFields.WEEK_BASED_YEAR),
                    instant.get(IsoFields.WEEK_OF_WEEK_BASED_YEAR));
            case "MONTH" -> instant -> YearMonth.from(instant).toString();
            default -> instant -> instant.toLocalDate().toString();
        };

        Map<String, RevenueBucket> buckets = new LinkedHashMap<>();
        for (Payment payment : payments) {
            Instant timestamp = payment.getPaidAt() != null
                    ? payment.getPaidAt()
                    : payment.getCreatedAt();
            if (timestamp == null) {
                continue;
            }
            String key = keyFor.apply(timestamp.atZone(displayTimeZone));
            RevenueBucket current = buckets.get(key);
            if (current == null) {
                buckets.put(key, new RevenueBucket(key, payment.getAmount(), 1));
            } else {
                buckets.put(key, new RevenueBucket(
                        key, current.amount().add(payment.getAmount()), current.paymentCount() + 1));
            }
        }
        List<RevenueBucket> ordered = buckets.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(Map.Entry::getValue)
                .toList();

        return new RevenueReportResponse(
                from == null ? null : from.atZone(displayTimeZone),
                to == null ? null : to.atZone(displayTimeZone),
                grouping,
                sumAmounts(payments),
                payments.size(),
                revenueByMethod(payments),
                ordered);
    }

    public SessionReportResponse sessions(
            Instant from,
            Instant to,
            Long lotId,
            ParkingSessionStatus status,
            Long vehicleId,
            VehicleType vehicleType) {
        List<ParkingSession> sessions = sessionRepository.findAll(
                sessionSpec(from, to, lotId, status, vehicleId, vehicleType),
                org.springframework.data.domain.Sort.by("entryTime").descending());
        Map<Long, Vehicle> vehiclesById = vehiclesById();
        Map<Long, ParkingLot> lotsById = lotsById();
        return new SessionReportResponse(
                sessions.size(),
                sessions.stream()
                        .map(session -> toSessionResponse(session, vehiclesById, lotsById))
                        .toList());
    }

    public PaymentReportResponse payments(
            Instant from,
            Instant to,
            Long lotId,
            PaymentMethod method,
            PaymentStatus status) {
        List<Payment> payments = paymentRepository.findAll(
                paymentSpec(from, to, method, status, sessionIdsForLot(lotId), "createdAt"),
                org.springframework.data.domain.Sort.by("createdAt").descending());
        BigDecimal successful = payments.stream()
                .filter(payment -> payment.getPaymentStatus() == PaymentStatus.SUCCESS)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new PaymentReportResponse(
                payments.size(),
                successful,
                payments.stream()
                        .map(payment -> PaymentResponse.from(payment, clock, displayTimeZone))
                        .toList(),
                outstanding(from, to, lotId));
    }

    public OccupancyReportResponse occupancy(Instant from, Instant to, Long lotId) {
        List<ParkingLot> lots = lotId == null
                ? parkingLotRepository.findAll()
                : parkingLotRepository.findById(lotId).map(List::of).orElse(List.of());
        Map<Long, ParkingLot> lotsById = lotsById();

        long totalCapacity = 0;
        long occupiedNow = 0;
        List<OccupancyLotResponse> rows = new ArrayList<>();
        for (ParkingLot lot : lots) {
            long occupied = parkingLotRepository.countOccupiedSpaces(lot.getLotId());
            int capacity = lot.getTotalCapacity() == null ? 0 : lot.getTotalCapacity();
            List<ParkingSession> inPeriod = sessionRepository.findAll(
                    sessionSpec(from, to, lot.getLotId(), null, null, null));
            if (lot.getStatus() == ParkingLotStatus.ACTIVE) {
                totalCapacity += capacity;
                occupiedNow += occupied;
            }
            rows.add(new OccupancyLotResponse(
                    lot.getLotId(),
                    lot.getLotName(),
                    lot.getStatus(),
                    capacity,
                    occupied,
                    capacity - occupied,
                    inPeriod.size(),
                    inPeriod.stream()
                            .filter(session -> session.getStatus() == ParkingSessionStatus.COMPLETED)
                            .count()));
        }
        return new OccupancyReportResponse(
                totalCapacity, occupiedNow, totalCapacity - occupiedNow, rows);
    }

    private List<OutstandingPaymentResponse> outstanding(Instant from, Instant to, Long lotId) {
        List<ParkingSession> awaiting = sessionRepository.findAll(
                sessionSpec(from, to, lotId, ParkingSessionStatus.AWAITING_PAYMENT, null, null));
        Map<Long, ParkingLot> lotsById = lotsById();
        Map<Long, String> platesById = vehicleRepository.findAll().stream()
                .collect(Collectors.toMap(Vehicle::getVehicleId, Vehicle::getPlateNumber));
        List<OutstandingPaymentResponse> result = new ArrayList<>();
        for (ParkingSession session : awaiting) {
            if (session.getCalculatedFee() == null) {
                continue;
            }
            BigDecimal paid = paymentRepository
                    .findAmountsBySessionIdAndStatus(session.getSessionId(), PaymentStatus.SUCCESS)
                    .stream()
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal remaining = session.getCalculatedFee().subtract(paid);
            if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }
            ParkingLot lot = lotsById.get(session.getLotId());
            result.add(new OutstandingPaymentResponse(
                    session.getSessionId(),
                    platesById.get(session.getVehicleId()),
                    session.getLotId(),
                    lot == null ? null : lot.getLotName(),
                    session.getCalculatedFee(),
                    paid,
                    remaining,
                    session.getEntryTime().atZone(displayTimeZone)));
        }
        return result;
    }

    private BigDecimal revenueBetween(Instant from, Instant to, Long lotId, PaymentMethod method) {
        return sumAmounts(successfulPaymentsBetween(from, to, sessionIdsForLot(lotId), method));
    }

    private List<Payment> successfulPaymentsBetween(
            Instant from, Instant to, List<Long> sessionIds, PaymentMethod method) {
        return paymentRepository.findAll(
                paymentSpec(from, to, method, PaymentStatus.SUCCESS, sessionIds, "paidAt"));
    }

    private Specification<Payment> paymentSpec(
            Instant from,
            Instant to,
            PaymentMethod method,
            PaymentStatus status,
            List<Long> sessionIds,
            String dateField) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<Instant>get(dateField), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.<Instant>get(dateField), to));
            }
            if (method != null) {
                predicates.add(cb.equal(root.get("paymentMethod"), method));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("paymentStatus"), status));
            }
            if (sessionIds != null) {
                predicates.add(root.get("sessionId").in(sessionIds));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private Specification<ParkingSession> sessionSpec(
            Instant from,
            Instant to,
            Long lotId,
            ParkingSessionStatus status,
            Long vehicleId,
            VehicleType vehicleType) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<Instant>get("entryTime"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.<Instant>get("entryTime"), to));
            }
            if (lotId != null) {
                predicates.add(cb.equal(root.get("lotId"), lotId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (vehicleId != null) {
                predicates.add(cb.equal(root.get("vehicleId"), vehicleId));
            }
            if (vehicleType != null) {
                Subquery<Long> subquery = query.subquery(Long.class);
                Root<Vehicle> vehicleRoot = subquery.from(Vehicle.class);
                subquery.select(vehicleRoot.get("vehicleId"))
                        .where(cb.equal(vehicleRoot.get("vehicleType"), vehicleType));
                predicates.add(root.get("vehicleId").in(subquery));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private List<Long> sessionIdsForLot(Long lotId) {
        if (lotId == null) {
            return null;
        }
        return sessionRepository.findAll((root, query, cb) -> cb.equal(root.get("lotId"), lotId))
                .stream()
                .map(ParkingSession::getSessionId)
                .toList();
    }

    private Map<PaymentMethod, BigDecimal> revenueByMethod(List<Payment> payments) {
        Map<PaymentMethod, BigDecimal> totals = new EnumMap<>(PaymentMethod.class);
        for (Payment payment : payments) {
            totals.merge(payment.getPaymentMethod(), payment.getAmount(), BigDecimal::add);
        }
        return totals;
    }

    private static BigDecimal sumAmounts(List<Payment> payments) {
        return payments.stream()
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private ParkingSessionResponse toSessionResponse(
            ParkingSession session, Map<Long, Vehicle> vehiclesById, Map<Long, ParkingLot> lotsById) {
        Vehicle vehicle = vehiclesById.get(session.getVehicleId());
        ParkingLot lot = lotsById.get(session.getLotId());
        return ParkingSessionResponse.from(
                session,
                vehicle == null ? null : vehicle.getPlateNumber(),
                lot == null ? null : lot.getLotName(),
                displayTimeZone);
    }

    private Map<Long, Vehicle> vehiclesById() {
        return vehicleRepository.findAll().stream()
                .collect(Collectors.toMap(Vehicle::getVehicleId, Function.identity()));
    }

    private Map<Long, ParkingLot> lotsById() {
        return parkingLotRepository.findAll().stream()
                .collect(Collectors.toMap(ParkingLot::getLotId, Function.identity()));
    }

    private static Instant startOfDay(ZonedDateTime now) {
        return now.toLocalDate().atStartOfDay(now.getZone()).toInstant();
    }

    private static Instant startOfWeek(ZonedDateTime now) {
        return now.toLocalDate()
                .with(DayOfWeek.MONDAY)
                .atStartOfDay(now.getZone())
                .toInstant();
    }

    private static Instant startOfMonth(ZonedDateTime now) {
        return now.toLocalDate().withDayOfMonth(1).atStartOfDay(now.getZone()).toInstant();
    }
}
