package com.parking.ticket.controller;

import com.parking.auth.security.CurrentUserProvider;
import com.parking.common.constants.ApiPaths;
import com.parking.common.response.ApiResponse;
import com.parking.ticket.dto.GenerateTicketRequest;
import com.parking.ticket.dto.TicketResponse;
import com.parking.ticket.dto.TicketValidationResponse;
import com.parking.ticket.entity.TicketEventType;
import com.parking.ticket.service.TicketService;
import jakarta.validation.Valid;
import java.time.Clock;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TicketController {

    private final TicketService ticketService;
    private final CurrentUserProvider currentUserProvider;
    private final Clock clock;

    public TicketController(
            TicketService ticketService, CurrentUserProvider currentUserProvider, Clock clock) {
        this.ticketService = ticketService;
        this.currentUserProvider = currentUserProvider;
        this.clock = clock;
    }

    @PostMapping(ApiPaths.BASE + "/tickets/generate")
    public ResponseEntity<ApiResponse<TicketResponse>> generate(
            @Valid @RequestBody GenerateTicketRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "QR ticket generated successfully",
                ticketService.generate(request.sessionId(), currentUserProvider.require().userId()),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/tickets/validate/{token}")
    public ResponseEntity<ApiResponse<TicketValidationResponse>> validate(@PathVariable String token) {
        return ResponseEntity.ok(ApiResponse.success("QR ticket is valid", ticketService.validate(token), clock));
    }

    @PostMapping(ApiPaths.BASE + "/tickets/{id}/reissue")
    public ResponseEntity<ApiResponse<TicketResponse>> reissue(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                "QR ticket reissued successfully",
                ticketService.issue(id, currentUserProvider.require().userId(), TicketEventType.REISSUED),
                clock));
    }

    @PostMapping(ApiPaths.BASE + "/tickets/{id}/invalidate")
    public ResponseEntity<ApiResponse<Void>> invalidate(@PathVariable Long id) {
        ticketService.invalidate(id, currentUserProvider.require().userId());
        return ResponseEntity.ok(ApiResponse.success("QR ticket invalidated successfully", clock));
    }
}
