package com.parking.report.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.parking.common.constants.ApiPaths;
import com.parking.common.response.ApiResponse;
import com.parking.payment.entity.PaymentMethod;
import com.parking.payment.entity.PaymentStatus;
import com.parking.report.dto.DashboardSummaryResponse;
import com.parking.report.dto.OccupancyReportResponse;
import com.parking.report.dto.PaymentReportResponse;
import com.parking.report.dto.RevenueReportResponse;
import com.parking.report.dto.SessionReportResponse;
import com.parking.report.service.ReportService;
import com.parking.session.entity.ParkingSessionStatus;
import com.parking.vehicle.entity.VehicleType;
import java.time.Clock;
import java.time.Instant;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Reports", description = "ADMIN and ATTENDANT only; read-only")
@SecurityRequirement(name = "bearerAuth")
public class ReportController {

    private final ReportService reportService;
    private final Clock clock;

    public ReportController(ReportService reportService, Clock clock) {
        this.reportService = reportService;
        this.clock = clock;
    }

    @GetMapping(ApiPaths.BASE + "/dashboard/summary")
    public ResponseEntity<ApiResponse<DashboardSummaryResponse>> dashboard() {
        return ResponseEntity.ok(ApiResponse.success(
                "Dashboard summary retrieved", reportService.dashboard(), clock));
    }

    @GetMapping(ApiPaths.BASE + "/reports/revenue")
    public ResponseEntity<ApiResponse<RevenueReportResponse>> revenue(
            @RequestParam(value = "from", required = false) Instant from,
            @RequestParam(value = "to", required = false) Instant to,
            @RequestParam(value = "groupBy", required = false) String groupBy,
            @RequestParam(value = "lotId", required = false) Long lotId,
            @RequestParam(value = "paymentMethod", required = false) PaymentMethod paymentMethod) {
        return ResponseEntity.ok(ApiResponse.success(
                "Revenue report retrieved",
                reportService.revenue(from, to, groupBy, lotId, paymentMethod),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/reports/sessions")
    public ResponseEntity<ApiResponse<SessionReportResponse>> sessions(
            @RequestParam(value = "from", required = false) Instant from,
            @RequestParam(value = "to", required = false) Instant to,
            @RequestParam(value = "lotId", required = false) Long lotId,
            @RequestParam(value = "status", required = false) ParkingSessionStatus status,
            @RequestParam(value = "vehicleId", required = false) Long vehicleId,
            @RequestParam(value = "vehicleType", required = false) VehicleType vehicleType) {
        return ResponseEntity.ok(ApiResponse.success(
                "Session report retrieved",
                reportService.sessions(from, to, lotId, status, vehicleId, vehicleType),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/reports/payments")
    public ResponseEntity<ApiResponse<PaymentReportResponse>> payments(
            @RequestParam(value = "from", required = false) Instant from,
            @RequestParam(value = "to", required = false) Instant to,
            @RequestParam(value = "lotId", required = false) Long lotId,
            @RequestParam(value = "method", required = false) PaymentMethod method,
            @RequestParam(value = "status", required = false) PaymentStatus status) {
        return ResponseEntity.ok(ApiResponse.success(
                "Payment report retrieved",
                reportService.payments(from, to, lotId, method, status),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/reports/occupancy")
    public ResponseEntity<ApiResponse<OccupancyReportResponse>> occupancy(
            @RequestParam(value = "from", required = false) Instant from,
            @RequestParam(value = "to", required = false) Instant to,
            @RequestParam(value = "lotId", required = false) Long lotId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Occupancy report retrieved", reportService.occupancy(from, to, lotId), clock));
    }
}
