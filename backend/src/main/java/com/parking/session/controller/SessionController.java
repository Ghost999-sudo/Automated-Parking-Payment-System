package com.parking.session.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.parking.auth.security.CurrentUserProvider;
import com.parking.common.constants.ApiPaths;
import com.parking.common.response.ApiResponse;
import com.parking.session.dto.CheckInRequest;
import com.parking.session.dto.CheckInResponse;
import com.parking.session.dto.CheckoutQuoteResponse;
import com.parking.session.dto.ParkingSessionResponse;
import com.parking.session.service.SessionService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Parking sessions", description = "Staff: all sessions. OWNER: own sessions and read-only estimates")
@SecurityRequirement(name = "bearerAuth")
public class SessionController {

    private final SessionService sessionService;
    private final CurrentUserProvider currentUserProvider;
    private final Clock clock;

    public SessionController(
            SessionService sessionService, CurrentUserProvider currentUserProvider, Clock clock) {
        this.sessionService = sessionService;
        this.currentUserProvider = currentUserProvider;
        this.clock = clock;
    }

    @PostMapping(ApiPaths.BASE + "/sessions/check-in")
    public ResponseEntity<ApiResponse<CheckInResponse>> checkIn(
            @Valid @RequestBody CheckInRequest request, HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Vehicle checked in successfully",
                sessionService.checkIn(
                        request, currentUserProvider.require(), httpRequest.getRemoteAddr()),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/sessions/active")
    public ResponseEntity<ApiResponse<List<ParkingSessionResponse>>> active(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        var pageable = com.parking.common.pagination.PageRequestParser.parse(
                page, size, sort, "entryTime", org.springframework.data.domain.Sort.Direction.DESC);
        var result = sessionService.findActive(currentUserProvider.require(), pageable);
        return ResponseEntity.ok()
                .headers(com.parking.common.pagination.PageHeaders.from(result))
                .body(ApiResponse.success("Active sessions retrieved", result.getContent(), clock));
    }

    @GetMapping(ApiPaths.BASE + "/sessions/{id}")
    public ResponseEntity<ApiResponse<ParkingSessionResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                "Parking session retrieved",
                sessionService.findById(id, currentUserProvider.require()),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/sessions/{id}/estimate")
    public ResponseEntity<ApiResponse<CheckoutQuoteResponse>> estimate(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                "Parking charge estimate retrieved",
                sessionService.estimate(id, currentUserProvider.require()),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/vehicles/{vehicleId}/sessions")
    public ResponseEntity<ApiResponse<List<ParkingSessionResponse>>> vehicleHistory(
            @PathVariable Long vehicleId,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        var pageable = com.parking.common.pagination.PageRequestParser.parse(
                page, size, sort, "entryTime", org.springframework.data.domain.Sort.Direction.DESC);
        var result = sessionService.findByVehicleId(vehicleId, currentUserProvider.require(), pageable);
        return ResponseEntity.ok()
                .headers(com.parking.common.pagination.PageHeaders.from(result))
                .body(ApiResponse.success(
                        "Vehicle parking history retrieved", result.getContent(), clock));
    }

    @PostMapping(ApiPaths.BASE + "/sessions/{id}/checkout-quote")
    public ResponseEntity<ApiResponse<CheckoutQuoteResponse>> checkoutQuote(
            @PathVariable Long id, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success(
                "Checkout quotation calculated",
                sessionService.checkoutQuote(
                        id, currentUserProvider.require().userId(), httpRequest.getRemoteAddr()),
                clock));
    }

    @PostMapping(ApiPaths.BASE + "/sessions/{id}/complete")
    public ResponseEntity<ApiResponse<ParkingSessionResponse>> complete(
            @PathVariable Long id, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success(
                "Parking session completed",
                sessionService.complete(
                        id, currentUserProvider.require().userId(), httpRequest.getRemoteAddr()),
                clock));
    }
}
