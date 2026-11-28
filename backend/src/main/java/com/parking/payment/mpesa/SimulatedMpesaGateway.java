package com.parking.payment.mpesa;

import java.math.BigDecimal;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Deterministic offline gateway so the whole payment lifecycle can be tested locally. */
@Component
@ConditionalOnProperty(name = "parking.mpesa.mode", havingValue = "simulated", matchIfMissing = true)
public class SimulatedMpesaGateway implements MpesaGateway {

    @Override
    public StkPushResult stkPush(
            String phoneNumber,
            BigDecimal amount,
            String accountReference,
            String description,
            String idempotencyKey) {
        return new StkPushResult(
                "SIM-MERCHANT-" + idempotencyKey,
                "SIM-" + idempotencyKey,
                "0",
                "Accepted by simulated gateway");
    }
}
