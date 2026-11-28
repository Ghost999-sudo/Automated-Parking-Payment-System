package com.parking.wallet.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "wallet_transactions")
public class WalletTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "wallet_transaction_id")
    private Long walletTransactionId;

    @Column(name = "wallet_id", nullable = false)
    private Long walletId;

    @Column(name = "payment_id")
    private Long paymentId;

    @Column(name = "amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(name = "transaction_type", nullable = false, length = 30)
    private WalletTransactionType transactionType;

    @Column(name = "reference_code", nullable = false, length = 100, unique = true)
    private String referenceCode;

    @Column(name = "balance_after", nullable = false, precision = 12, scale = 2)
    private BigDecimal balanceAfter;

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    protected WalletTransaction() {
    }

    public WalletTransaction(
            Long walletId,
            Long paymentId,
            BigDecimal amount,
            WalletTransactionType transactionType,
            String referenceCode,
            BigDecimal balanceAfter) {
        this.walletId = walletId;
        this.paymentId = paymentId;
        this.amount = amount;
        this.transactionType = transactionType;
        this.referenceCode = referenceCode;
        this.balanceAfter = balanceAfter;
    }

    public Long getWalletTransactionId() {
        return walletTransactionId;
    }

    public Long getWalletId() {
        return walletId;
    }

    public Long getPaymentId() {
        return paymentId;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public WalletTransactionType getTransactionType() {
        return transactionType;
    }

    public String getReferenceCode() {
        return referenceCode;
    }

    public BigDecimal getBalanceAfter() {
        return balanceAfter;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
