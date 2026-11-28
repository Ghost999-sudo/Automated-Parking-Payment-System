package com.parking.payment.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.parking.auth.security.CurrentUserProvider;
import com.parking.common.constants.ApiPaths;
import com.parking.common.response.ApiResponse;
import com.parking.payment.dto.InitiatePaymentRequest;
import com.parking.payment.dto.PaymentResponse;
import com.parking.payment.dto.RecordCashPaymentRequest;
import com.parking.payment.entity.PaymentStatus;
import com.parking.payment.service.PaymentService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Clock;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@Tag(name = "Payments", description = "Staff and owning owners; callback endpoint is public with shared-secret authentication")
public class PaymentController {

    private static final String SECRET_HEADER = "X-Callback-Secret";

    private final PaymentService paymentService;
    private final CurrentUserProvider currentUserProvider;
    private final Clock clock;

    public PaymentController(
            PaymentService paymentService, CurrentUserProvider currentUserProvider, Clock clock) {
        this.paymentService = paymentService;
        this.currentUserProvider = currentUserProvider;
        this.clock = clock;
    }

    @SecurityRequirement(name = "bearerAuth")
    @PostMapping(ApiPaths.BASE + "/payments/mpesa")
    public ResponseEntity<ApiResponse<PaymentResponse>> initiateMpesa(
            @Valid @RequestBody InitiatePaymentRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "M-Pesa payment request submitted",
                paymentService.initiateMpesa(
                        request,
                        currentUserProvider.require(),
                        httpRequest.getRemoteAddr(),
                        idempotencyKey),
                clock));
    }

    @SecurityRequirement(name = "bearerAuth")
    @PostMapping(ApiPaths.BASE + "/payments/wallet")
    public ResponseEntity<ApiResponse<PaymentResponse>> payByWallet(
            @Valid @RequestBody InitiatePaymentRequest request, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success(
                "Wallet payment recorded",
                paymentService.payByWallet(
                        request, currentUserProvider.require(), httpRequest.getRemoteAddr()),
                clock));
    }

    @SecurityRequirement(name = "bearerAuth")
    @PostMapping(ApiPaths.BASE + "/payments/cash")
    public ResponseEntity<ApiResponse<PaymentResponse>> recordCash(
            @Valid @RequestBody RecordCashPaymentRequest request, HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Cash payment recorded",
                paymentService.recordCash(
                        request, currentUserProvider.require(), httpRequest.getRemoteAddr()),
                clock));
    }

    @Operation(
            summary = "M-Pesa callback",
            description = "Public Daraja callback; authenticated by the X-Callback-Secret header, not by JWT.")
    @PostMapping(ApiPaths.BASE + "/payments/callback")
    public ResponseEntity<ApiResponse<?>> callback(
            @RequestBody JsonNode payload,
            @RequestHeader(value = SECRET_HEADER, required = false) String headerSecret) {
        return ResponseEntity.ok(ApiResponse.success(
                "Callback accepted",
                paymentService.handleCallback(payload, headerSecret),
                clock));
    }

    @SecurityRequirement(name = "bearerAuth")
    @GetMapping(ApiPaths.BASE + "/payments")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> list(
            @RequestParam(value = "sessionId", required = false) Long sessionId,
            @RequestParam(value = "status", required = false) PaymentStatus status,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        var pageable = com.parking.common.pagination.PageRequestParser.parse(
                page, size, sort, "createdAt", org.springframework.data.domain.Sort.Direction.DESC);
        var result = paymentService.findAll(currentUserProvider.require(), sessionId, status, pageable);
        return ResponseEntity.ok()
                .headers(com.parking.common.pagination.PageHeaders.from(result))
                .body(ApiResponse.success("Payments retrieved", result.getContent(), clock));
    }

    @SecurityRequirement(name = "bearerAuth")
    @GetMapping(ApiPaths.BASE + "/payments/{id}")
    public ResponseEntity<ApiResponse<PaymentResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                "Payment retrieved",
                paymentService.findById(id, currentUserProvider.require()),
                clock));
    }
}
