package com.parking.vehicle.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.parking.auth.security.CurrentUserProvider;
import com.parking.auth.service.AuthenticatedUser;
import com.parking.common.constants.ApiPaths;
import com.parking.common.response.ApiResponse;
import com.parking.vehicle.dto.CreateVehicleRequest;
import com.parking.vehicle.dto.UpdateVehicleRequest;
import com.parking.vehicle.dto.VehicleResponse;
import com.parking.vehicle.service.VehicleService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Clock;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Vehicles", description = "Read: ADMIN, ATTENDANT, owning OWNER. Write: ADMIN, ATTENDANT")
@SecurityRequirement(name = "bearerAuth")
@RequestMapping(ApiPaths.BASE + "/vehicles")
public class VehicleController {

    private final VehicleService vehicleService;
    private final CurrentUserProvider currentUserProvider;
    private final Clock clock;

    public VehicleController(
            VehicleService vehicleService, CurrentUserProvider currentUserProvider, Clock clock) {
        this.vehicleService = vehicleService;
        this.currentUserProvider = currentUserProvider;
        this.clock = clock;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<VehicleResponse>>> list(
            @RequestParam(required = false) String plateNumber,
            @RequestParam(required = false) Long ownerId,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        AuthenticatedUser principal = currentUserProvider.require();
        var pageable = com.parking.common.pagination.PageRequestParser.parse(page, size, sort, "vehicleId");
        var result = vehicleService.findAll(plateNumber, ownerId, principal, pageable);
        return ResponseEntity.ok()
                .headers(com.parking.common.pagination.PageHeaders.from(result))
                .body(ApiResponse.success("Vehicles retrieved", result.getContent(), clock));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<VehicleResponse>> create(
            @Valid @RequestBody CreateVehicleRequest request,
            HttpServletRequest httpRequest) {
        AuthenticatedUser principal = currentUserProvider.require();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Vehicle registered successfully",
                vehicleService.create(request, principal.userId(), httpRequest.getRemoteAddr()),
                clock));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<VehicleResponse>> get(@PathVariable Long id) {
        AuthenticatedUser principal = currentUserProvider.require();
        return ResponseEntity.ok(ApiResponse.success(
                "Vehicle retrieved",
                vehicleService.findById(id, principal),
                clock));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<VehicleResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateVehicleRequest request,
            HttpServletRequest httpRequest) {
        AuthenticatedUser principal = currentUserProvider.require();
        return ResponseEntity.ok(ApiResponse.success(
                "Vehicle updated successfully",
                vehicleService.update(id, request, principal.userId(), httpRequest.getRemoteAddr()),
                clock));
    }
}
