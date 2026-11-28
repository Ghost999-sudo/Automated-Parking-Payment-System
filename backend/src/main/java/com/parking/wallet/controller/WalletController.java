package com.parking.wallet.controller;

import com.parking.auth.security.CurrentUserProvider;
import com.parking.common.constants.ApiPaths;
import com.parking.common.response.ApiResponse;
import com.parking.payment.mpesa.MpesaGateway;
import com.parking.wallet.dto.DepositRequest;
import com.parking.wallet.dto.DepositResponse;
import com.parking.wallet.dto.WalletResponse;
import com.parking.wallet.dto.WalletTransactionResponse;
import com.parking.wallet.service.WalletService;
import jakarta.validation.Valid;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class WalletController {

    private static final String CURRENCY = "KES";

    private final WalletService walletService;
    private final MpesaGateway mpesaGateway;
    private final CurrentUserProvider currentUserProvider;
    private final Clock clock;

    public WalletController(
            WalletService walletService,
            MpesaGateway mpesaGateway,
            CurrentUserProvider currentUserProvider,
            Clock clock) {
        this.walletService = walletService;
        this.mpesaGateway = mpesaGateway;
        this.currentUserProvider = currentUserProvider;
        this.clock = clock;
    }

    @GetMapping(ApiPaths.BASE + "/wallet")
    public ResponseEntity<ApiResponse<WalletResponse>> get() {
        return ResponseEntity.ok(ApiResponse.success(
                "Wallet retrieved",
                walletService.getOrCreate(currentUserProvider.require().userId()),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/wallet/transactions")
    public ResponseEntity<ApiResponse<List<WalletTransactionResponse>>> transactions() {
        return ResponseEntity.ok(ApiResponse.success(
                "Wallet transactions retrieved",
                walletService.transactions(currentUserProvider.require().userId()),
                clock));
    }

    /** Initiates an M-Pesa deposit. The wallet is credited only after a verified callback. */
    @PostMapping(ApiPaths.BASE + "/wallet/deposit")
    public ResponseEntity<ApiResponse<DepositResponse>> deposit(@Valid @RequestBody DepositRequest request) {
        Long ownerId = currentUserProvider.require().userId();
        walletService.getOrCreate(ownerId);
        String idempotencyKey = UUID.randomUUID().toString();
        MpesaGateway.StkPushResult result = mpesaGateway.stkPush(
                request.phoneNumber(),
                request.amount(),
                "WALLET-" + ownerId,
                "Wallet deposit",
                idempotencyKey);
        return ResponseEntity.ok(ApiResponse.success(
                "Wallet deposit initiated",
                new DepositResponse(
                        result.checkoutRequestId(),
                        result.merchantRequestId(),
                        request.amount(),
                        CURRENCY,
                        result.responseCode()),
                clock));
    }
}
