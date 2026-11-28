package com.parking.payment.dto;

public record CallbackResponse(boolean accepted, String processingStatus, Long paymentId, String message) {
}
