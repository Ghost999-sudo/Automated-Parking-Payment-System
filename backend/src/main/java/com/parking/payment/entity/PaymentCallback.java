package com.parking.payment.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

@Entity
@Table(
        name = "payment_callbacks",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_provider_event",
                columnNames = {"provider_name", "provider_event_id"}))
public class PaymentCallback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "callback_id")
    private Long callbackId;

    @Column(name = "payment_id")
    private Long paymentId;

    @Column(name = "provider_name", nullable = false, length = 50)
    private String providerName;

    @Column(name = "provider_event_id", length = 150)
    private String providerEventId;

    @Column(name = "merchant_request_id", length = 150)
    private String merchantRequestId;

    @Column(name = "checkout_request_id", length = 150)
    private String checkoutRequestId;

    @Column(name = "payload", nullable = false, columnDefinition = "LONGTEXT")
    private String payload;

    @Enumerated(EnumType.STRING)
    @Column(name = "processing_status", nullable = false, length = 20)
    private CallbackProcessingStatus processingStatus;

    @Column(name = "received_at", insertable = false, updatable = false)
    private Instant receivedAt;

    @Column(name = "processed_at")
    private Instant processedAt;

    protected PaymentCallback() {
    }

    public PaymentCallback(
            Long paymentId,
            String providerName,
            String providerEventId,
            String merchantRequestId,
            String checkoutRequestId,
            String payload,
            CallbackProcessingStatus processingStatus,
            Instant processedAt) {
        this.paymentId = paymentId;
        this.providerName = providerName;
        this.providerEventId = providerEventId;
        this.merchantRequestId = merchantRequestId;
        this.checkoutRequestId = checkoutRequestId;
        this.payload = payload;
        this.processingStatus = processingStatus;
        this.processedAt = processedAt;
    }

    public Long getCallbackId() {
        return callbackId;
    }

    public Long getPaymentId() {
        return paymentId;
    }

    public String getProviderName() {
        return providerName;
    }

    public String getProviderEventId() {
        return providerEventId;
    }

    public String getCheckoutRequestId() {
        return checkoutRequestId;
    }

    public CallbackProcessingStatus getProcessingStatus() {
        return processingStatus;
    }

    public void setPaymentId(Long paymentId) {
        this.paymentId = paymentId;
    }

    public void setProcessingStatus(CallbackProcessingStatus processingStatus) {
        this.processingStatus = processingStatus;
    }

    public void setProcessedAt(Instant processedAt) {
        this.processedAt = processedAt;
    }
}
