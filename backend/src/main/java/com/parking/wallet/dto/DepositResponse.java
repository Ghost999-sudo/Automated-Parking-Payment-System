package com.parking.wallet.dto;

import java.math.BigDecimal;

public record DepositResponse(
        String checkoutRequestId,
        String merchantRequestId,
        BigDecimal amount,
        String currency,
        String status) {
}
