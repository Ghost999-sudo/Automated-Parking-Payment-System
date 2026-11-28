package com.parking.pricing.repository;

import com.parking.pricing.entity.PricingRule;
import com.parking.vehicle.entity.VehicleType;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PricingRuleRepository extends JpaRepository<PricingRule, Long> {

    /**
     * Intervals are treated as half-open: [effectiveFrom, effectiveUntil). A null
     * effectiveUntil means the rule remains effective indefinitely. Returns a count
     * because MariaDB reports boolean expressions as INTEGER, which cannot be cast
     * directly to a Java boolean by Spring Data JPA.
     */
    @Query(value = """
            select count(*) from pricing_rules r
            where r.pricing_rule_id <> :excludeId
              and r.lot_id = :lotId
              and r.vehicle_type = :vehicleType
              and (:effectiveUntil is null or r.effective_from < :effectiveUntil)
              and (r.effective_until is null or :effectiveFrom < r.effective_until)
            """, nativeQuery = true)
    long countOverlappingPeriod(
            @Param("excludeId") Long excludeId,
            @Param("lotId") Long lotId,
            @Param("vehicleType") String vehicleType,
            @Param("effectiveFrom") Instant effectiveFrom,
            @Param("effectiveUntil") Instant effectiveUntil);

    /**
     * Finds rules whose effective window contains the given instant. Overlap protection
     * normally guarantees at most one result, but the list plus sorting keeps selection
     * deterministic if historical data contains more than one.
     */
    @Query("""
            select r from PricingRule r
            where r.lotId = :lotId
              and r.vehicleType = :vehicleType
              and r.status = com.parking.pricing.entity.PricingRuleStatus.ACTIVE
              and r.effectiveFrom <= :at
              and (r.effectiveUntil is null or r.effectiveUntil > :at)
            order by r.effectiveFrom desc, r.pricingRuleId desc
            """)
    List<PricingRule> findApplicableRules(
            @Param("lotId") Long lotId,
            @Param("vehicleType") VehicleType vehicleType,
            @Param("at") Instant at);
}
