package com.parking.pricing.service;

import com.parking.audit.service.AuditService;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.common.persistence.EntityRefresher;
import com.parking.parkinglot.repository.ParkingLotRepository;
import com.parking.pricing.dto.CreatePricingRuleRequest;
import com.parking.pricing.dto.PricingRuleResponse;
import com.parking.pricing.dto.PricingRuleStatusRequest;
import com.parking.pricing.dto.UpdatePricingRuleRequest;
import com.parking.pricing.entity.PricingRule;
import com.parking.pricing.repository.PricingRuleRepository;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Map;
import java.util.TreeSet;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class PricingRuleService {

    private final PricingRuleRepository pricingRuleRepository;
    private final ParkingLotRepository parkingLotRepository;
    private final AuditService auditService;
    private final EntityRefresher entityRefresher;
    private final ZoneId displayTimeZone;

    public PricingRuleService(
            PricingRuleRepository pricingRuleRepository,
            ParkingLotRepository parkingLotRepository,
            AuditService auditService,
            EntityRefresher entityRefresher,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone) {
        this.pricingRuleRepository = pricingRuleRepository;
        this.parkingLotRepository = parkingLotRepository;
        this.auditService = auditService;
        this.entityRefresher = entityRefresher;
        this.displayTimeZone = displayTimeZone;
    }

    public Page<PricingRuleResponse> findAll(Pageable pageable) {
        return pricingRuleRepository.findAll(pageable).map(this::toResponse);
    }

    public PricingRuleResponse findById(Long ruleId) {
        return toResponse(requireRule(ruleId));
    }

    @Transactional
    public PricingRuleResponse create(
            CreatePricingRuleRequest request, Long actorId, String ipAddress) {
        validateLot(request.lotId());
        lockLots(request.lotId());
        validatePeriod(request.effectiveFrom(), request.effectiveUntil());
        ensureNoOverlap(
                0L,
                request.lotId(),
                request.vehicleType().name(),
                request.effectiveFrom(),
                request.effectiveUntil());

        PricingRule rule = new PricingRule(
                request.lotId(),
                request.vehicleType(),
                request.hourlyRate(),
                request.gracePeriodMinutes(),
                request.billingIncrementMinutes(),
                request.effectiveFrom(),
                request.effectiveUntil(),
                request.status());

        PricingRule saved = pricingRuleRepository.saveAndFlush(rule);
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "PRICING_RULE_CREATED",
                "PRICING_RULE",
                saved.getPricingRuleId(),
                auditDetails(saved),
                ipAddress);
        return toResponse(saved);
    }

    @Transactional
    public PricingRuleResponse update(
            Long ruleId, UpdatePricingRuleRequest request, Long actorId, String ipAddress) {
        PricingRule rule = requireRule(ruleId);
        validateLot(request.lotId());
        lockLots(rule.getLotId(), request.lotId());
        validatePeriod(request.effectiveFrom(), request.effectiveUntil());
        ensureNoOverlap(
                ruleId,
                request.lotId(),
                request.vehicleType().name(),
                request.effectiveFrom(),
                request.effectiveUntil());

        rule.update(
                request.lotId(),
                request.vehicleType(),
                request.hourlyRate(),
                request.gracePeriodMinutes(),
                request.billingIncrementMinutes(),
                request.effectiveFrom(),
                request.effectiveUntil(),
                request.status());

        PricingRule saved = pricingRuleRepository.saveAndFlush(rule);
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "PRICING_RULE_UPDATED",
                "PRICING_RULE",
                saved.getPricingRuleId(),
                auditDetails(saved),
                ipAddress);
        return toResponse(saved);
    }

    @Transactional
    public PricingRuleResponse changeStatus(
            Long ruleId, PricingRuleStatusRequest request, Long actorId, String ipAddress) {
        PricingRule rule = requireRule(ruleId);
        rule.setStatus(request.status());

        PricingRule saved = pricingRuleRepository.saveAndFlush(rule);
        entityRefresher.refresh(saved);

        auditService.record(
                actorId,
                "PRICING_RULE_STATUS_CHANGED",
                "PRICING_RULE",
                saved.getPricingRuleId(),
                Map.of("status", saved.getStatus().name()),
                ipAddress);
        return toResponse(saved);
    }

    private PricingRule requireRule(Long ruleId) {
        return pricingRuleRepository.findById(ruleId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.PRICING_RULE_NOT_FOUND.code(),
                        "Pricing rule not found"));
    }

    private void validateLot(Long lotId) {
        if (!parkingLotRepository.existsById(lotId)) {
            throw new ApiException(
                    HttpStatus.NOT_FOUND,
                    ErrorCode.PARKING_LOT_NOT_FOUND.code(),
                    "Parking facility not found");
        }
    }

    /** Serializes overlap checks per facility row without changing the existing schema. */
    private void lockLots(Long... lotIds) {
        new TreeSet<>(java.util.Arrays.asList(lotIds)).forEach(lotId ->
                parkingLotRepository.findByIdForUpdate(lotId).orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.PARKING_LOT_NOT_FOUND.code(),
                        "Parking facility not found")));
    }

    private static void validatePeriod(Instant effectiveFrom, Instant effectiveUntil) {
        if (effectiveUntil != null && !effectiveUntil.isAfter(effectiveFrom)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.INVALID_PRICING_PERIOD.code(),
                    "effectiveUntil must be later than effectiveFrom");
        }
    }

    private void ensureNoOverlap(
            Long excludeId,
            Long lotId,
            String vehicleType,
            Instant effectiveFrom,
            Instant effectiveUntil) {
        if (pricingRuleRepository.countOverlappingPeriod(
                excludeId, lotId, vehicleType, effectiveFrom, effectiveUntil) > 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    ErrorCode.PRICING_PERIOD_OVERLAP.code(),
                    "An effective pricing period already exists for this facility and vehicle type");
        }
    }

    private static Map<String, Object> auditDetails(PricingRule rule) {
        return Map.of(
                "lotId", rule.getLotId(),
                "vehicleType", rule.getVehicleType().name(),
                "hourlyRate", rule.getHourlyRate());
    }

    private PricingRuleResponse toResponse(PricingRule rule) {
        return PricingRuleResponse.from(rule, displayTimeZone);
    }
}
