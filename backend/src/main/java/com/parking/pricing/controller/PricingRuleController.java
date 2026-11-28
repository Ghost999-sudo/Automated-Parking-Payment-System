package com.parking.pricing.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.parking.auth.security.CurrentUserProvider;
import com.parking.common.constants.ApiPaths;
import com.parking.common.response.ApiResponse;
import com.parking.pricing.dto.CreatePricingRuleRequest;
import com.parking.pricing.dto.PricingRuleResponse;
import com.parking.pricing.dto.PricingRuleStatusRequest;
import com.parking.pricing.dto.UpdatePricingRuleRequest;
import com.parking.pricing.service.PricingRuleService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Clock;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Pricing rules", description = "Read: ADMIN, ATTENDANT. Write: ADMIN")
@SecurityRequirement(name = "bearerAuth")
@RequestMapping(ApiPaths.BASE + "/pricing-rules")
public class PricingRuleController {

    private final PricingRuleService pricingRuleService;
    private final CurrentUserProvider currentUserProvider;
    private final Clock clock;

    public PricingRuleController(
            PricingRuleService pricingRuleService, CurrentUserProvider currentUserProvider, Clock clock) {
        this.pricingRuleService = pricingRuleService;
        this.currentUserProvider = currentUserProvider;
        this.clock = clock;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PricingRuleResponse>>> list(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        var pageable = com.parking.common.pagination.PageRequestParser.parse(page, size, sort, "pricingRuleId");
        var result = pricingRuleService.findAll(pageable);
        return ResponseEntity.ok()
                .headers(com.parking.common.pagination.PageHeaders.from(result))
                .body(ApiResponse.success("Pricing rules retrieved", result.getContent(), clock));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PricingRuleResponse>> create(
            @Valid @RequestBody CreatePricingRuleRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Pricing rule created successfully",
                pricingRuleService.create(
                        request, currentUserProvider.require().userId(), httpRequest.getRemoteAddr()),
                clock));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PricingRuleResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                "Pricing rule retrieved", pricingRuleService.findById(id), clock));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<PricingRuleResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePricingRuleRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success(
                "Pricing rule updated successfully",
                pricingRuleService.update(
                        id, request, currentUserProvider.require().userId(), httpRequest.getRemoteAddr()),
                clock));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<PricingRuleResponse>> changeStatus(
            @PathVariable Long id,
            @Valid @RequestBody PricingRuleStatusRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success(
                "Pricing rule status updated successfully",
                pricingRuleService.changeStatus(
                        id, request, currentUserProvider.require().userId(), httpRequest.getRemoteAddr()),
                clock));
    }
}
