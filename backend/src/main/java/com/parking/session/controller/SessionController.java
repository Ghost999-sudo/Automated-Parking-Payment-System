package com.parking.session.controller;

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
import org.springframework.web.bind.annotation.RestController;

@RestController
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
    public ResponseEntity<ApiResponse<List<ParkingSessionResponse>>> active() {
        return ResponseEntity.ok(ApiResponse.success(
                "Active sessions retrieved", sessionService.findActive(), clock));
    }

    @GetMapping(ApiPaths.BASE + "/sessions/{id}")
    public ResponseEntity<ApiResponse<ParkingSessionResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                "Parking session retrieved",
                sessionService.findById(id, currentUserProvider.require()),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/vehicles/{vehicleId}/sessions")
    public ResponseEntity<ApiResponse<List<ParkingSessionResponse>>> vehicleHistory(
            @PathVariable Long vehicleId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Vehicle parking history retrieved",
                sessionService.findByVehicleId(vehicleId, currentUserProvider.require()),
                clock));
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
