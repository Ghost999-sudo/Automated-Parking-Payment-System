package com.parking.report.dto;

import com.parking.session.dto.ParkingSessionResponse;
import java.util.List;

public record SessionReportResponse(long totalSessions, List<ParkingSessionResponse> sessions) {
}
