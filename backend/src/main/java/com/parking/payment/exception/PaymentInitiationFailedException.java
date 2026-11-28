package com.parking.payment.exception;

import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import org.springframework.http.HttpStatus;

/** Provider initiation failure that must preserve the failed payment record. */
public class PaymentInitiationFailedException extends ApiException {

    public PaymentInitiationFailedException(String message) {
        super(
                HttpStatus.BAD_GATEWAY,
                ErrorCode.PAYMENT_INITIATION_FAILED.code(),
                message == null || message.isBlank()
                        ? "M-Pesa initiation failed"
                        : "M-Pesa initiation failed: " + message);
    }
}
