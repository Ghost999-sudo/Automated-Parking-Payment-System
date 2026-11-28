package com.parking.report.dto;

import java.util.List;

public record OccupancyReportResponse(
        long totalCapacity,
        long occupiedNow,
        long availableNow,
        List<OccupancyLotResponse> lots) {
}
