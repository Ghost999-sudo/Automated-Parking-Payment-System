package com.parking.parkinglot.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.parking.auth.security.CurrentUserProvider;
import com.parking.common.constants.ApiPaths;
import com.parking.common.response.ApiResponse;
import com.parking.parkinglot.dto.CreateParkingLotRequest;
import com.parking.parkinglot.dto.OccupancyResponse;
import com.parking.parkinglot.dto.ParkingLotResponse;
import com.parking.parkinglot.dto.UpdateParkingLotRequest;
import com.parking.parkinglot.service.ParkingLotService;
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
@Tag(name = "Parking facilities", description = "Read: ADMIN, ATTENDANT. Write: ADMIN")
@SecurityRequirement(name = "bearerAuth")
@RequestMapping(ApiPaths.BASE + "/parking-lots")
public class ParkingLotController {

    private final ParkingLotService parkingLotService;
    private final CurrentUserProvider currentUserProvider;
    private final Clock clock;

    public ParkingLotController(
            ParkingLotService parkingLotService, CurrentUserProvider currentUserProvider, Clock clock) {
        this.parkingLotService = parkingLotService;
        this.currentUserProvider = currentUserProvider;
        this.clock = clock;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ParkingLotResponse>>> list(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        var pageable = com.parking.common.pagination.PageRequestParser.parse(page, size, sort, "lotId");
        var result = parkingLotService.findAll(pageable);
        return ResponseEntity.ok()
                .headers(com.parking.common.pagination.PageHeaders.from(result))
                .body(ApiResponse.success("Parking facilities retrieved", result.getContent(), clock));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ParkingLotResponse>> create(
            @Valid @RequestBody CreateParkingLotRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Parking facility created successfully",
                parkingLotService.create(
                        request, currentUserProvider.require().userId(), httpRequest.getRemoteAddr()),
                clock));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ParkingLotResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                "Parking facility retrieved", parkingLotService.findById(id), clock));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ParkingLotResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateParkingLotRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success(
                "Parking facility updated successfully",
                parkingLotService.update(
                        id, request, currentUserProvider.require().userId(), httpRequest.getRemoteAddr()),
                clock));
    }

    @GetMapping("/{id}/occupancy")
    public ResponseEntity<ApiResponse<OccupancyResponse>> occupancy(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                "Facility occupancy retrieved", parkingLotService.occupancy(id), clock));
    }
}
