package com.parking.ticket.dto;

import jakarta.validation.constraints.NotNull;

public record GenerateTicketRequest(@NotNull Long sessionId) {
}
