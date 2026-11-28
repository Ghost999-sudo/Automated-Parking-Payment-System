package com.parking.wallet.dto;

import com.parking.wallet.entity.Wallet;
import com.parking.wallet.entity.WalletStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public record WalletResponse(
        Long walletId,
        Long ownerId,
        BigDecimal balance,
        WalletStatus status,
        ZonedDateTime createdAt,
        ZonedDateTime updatedAt) {

    public static WalletResponse from(Wallet wallet, ZoneId displayTimeZone) {
        return new WalletResponse(
                wallet.getWalletId(),
                wallet.getOwnerId(),
                wallet.getBalance(),
                wallet.getStatus(),
                wallet.getCreatedAt() == null ? null : wallet.getCreatedAt().atZone(displayTimeZone),
                wallet.getUpdatedAt() == null ? null : wallet.getUpdatedAt().atZone(displayTimeZone));
    }
}
