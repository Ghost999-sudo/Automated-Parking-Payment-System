package com.parking.payment.mpesa;

import java.math.BigDecimal;

public interface MpesaGateway {

    StkPushResult stkPush(
            String phoneNumber,
            BigDecimal amount,
            String accountReference,
            String description,
            String idempotencyKey);

    record StkPushResult(
            String merchantRequestId,
            String checkoutRequestId,
            String responseCode,
            String responseDescription) {
    }
}
