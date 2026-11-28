package com.parking.payment.repository;

import com.parking.payment.entity.PaymentCallback;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentCallbackRepository extends JpaRepository<PaymentCallback, Long> {

    Optional<PaymentCallback> findByProviderNameAndProviderEventId(
            String providerName, String providerEventId);

    List<PaymentCallback> findByCheckoutRequestId(String checkoutRequestId);
}
