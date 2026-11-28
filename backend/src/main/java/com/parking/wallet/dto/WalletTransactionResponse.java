package com.parking.wallet.dto;

import com.parking.wallet.entity.WalletTransaction;
import com.parking.wallet.entity.WalletTransactionType;
import java.math.BigDecimal;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record WalletTransactionResponse(
        Long walletTransactionId,
        Long walletId,
        Long paymentId,
        BigDecimal amount,
        WalletTransactionType transactionType,
        String referenceCode,
        BigDecimal balanceAfter,
        ZonedDateTime createdAt) {

    public static WalletTransactionResponse from(WalletTransaction transaction, ZoneId displayTimeZone) {
        return new WalletTransactionResponse(
                transaction.getWalletTransactionId(),
                transaction.getWalletId(),
                transaction.getPaymentId(),
                transaction.getAmount(),
                transaction.getTransactionType(),
                transaction.getReferenceCode(),
                transaction.getBalanceAfter(),
                transaction.getCreatedAt() == null ? null : transaction.getCreatedAt().atZone(displayTimeZone));
    }
}
