package com.parking.wallet.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(
        name = "wallet_deposit_requests",
        uniqueConstraints = {
            @UniqueConstraint(
                    name = "uq_wallet_deposit_idempotency",
                    columnNames = "idempotency_key"),
            @UniqueConstraint(
                    name = "uq_wallet_deposit_checkout",
                    columnNames = "checkout_request_id")
        })
public class WalletDepositRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "deposit_request_id")
    private Long depositRequestId;

    @Column(name = "owner_id", nullable = false)
    private Long ownerId;

    @Column(name = "amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "phone_number", nullable = false, length = 20)
    private String phoneNumber;

    @Column(name = "account_reference", nullable = false, length = 100)
    private String accountReference;

    @Column(name = "idempotency_key", nullable = false, length = 100)
    private String idempotencyKey;

    @Column(name = "checkout_request_id", length = 150)
    private String checkoutRequestId;

    @Column(name = "merchant_request_id", length = 150)
    private String merchantRequestId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private WalletDepositRequestStatus status;

    @Column(name = "processed_at")
    private Instant processedAt;

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private Instant updatedAt;

    protected WalletDepositRequest() {
    }

    public WalletDepositRequest(
            Long ownerId,
            BigDecimal amount,
            String phoneNumber,
            String accountReference,
            String idempotencyKey,
            WalletDepositRequestStatus status) {
        this.ownerId = ownerId;
        this.amount = amount;
        this.phoneNumber = phoneNumber;
        this.accountReference = accountReference;
        this.idempotencyKey = idempotencyKey;
        this.status = status;
    }

    public Long getDepositRequestId() {
        return depositRequestId;
    }

    public Long getOwnerId() {
        return ownerId;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public String getAccountReference() {
        return accountReference;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public String getCheckoutRequestId() {
        return checkoutRequestId;
    }

    public String getMerchantRequestId() {
        return merchantRequestId;
    }

    public WalletDepositRequestStatus getStatus() {
        return status;
    }

    public Instant getProcessedAt() {
        return processedAt;
    }

    public void setCheckoutRequestId(String checkoutRequestId) {
        this.checkoutRequestId = checkoutRequestId;
    }

    public void setMerchantRequestId(String merchantRequestId) {
        this.merchantRequestId = merchantRequestId;
    }

    public void setStatus(WalletDepositRequestStatus status) {
        this.status = status;
    }

    public void setProcessedAt(Instant processedAt) {
        this.processedAt = processedAt;
    }
}
