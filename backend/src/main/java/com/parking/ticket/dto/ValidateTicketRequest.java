package com.parking.ticket.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** QR token submitted in a POST body instead of a URL path. */
public record ValidateTicketRequest(
        @NotBlank(message = "token is required")
        @Size(max = 500, message = "token must not exceed 500 characters")
        String token) {
}
