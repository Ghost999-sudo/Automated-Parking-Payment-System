package com.parking.wallet.controller;

import com.parking.auth.security.CurrentUserProvider;
import com.parking.common.constants.ApiPaths;
import com.parking.common.response.ApiResponse;
import com.parking.wallet.dto.DepositRequest;
import com.parking.wallet.dto.DepositResponse;
import com.parking.wallet.dto.WalletResponse;
import com.parking.wallet.dto.WalletTransactionResponse;
import com.parking.wallet.service.WalletDepositService;
import com.parking.wallet.service.WalletService;
import jakarta.validation.Valid;
import java.time.Clock;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class WalletController {

    private static final String CURRENCY = "KES";

    private final WalletService walletService;
    private final WalletDepositService walletDepositService;
    private final CurrentUserProvider currentUserProvider;
    private final Clock clock;

    public WalletController(
            WalletService walletService,
            WalletDepositService walletDepositService,
            CurrentUserProvider currentUserProvider,
            Clock clock) {
        this.walletService = walletService;
        this.walletDepositService = walletDepositService;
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
        WalletDepositService.DepositInitiation initiation = walletDepositService.initiate(
                ownerId, request.amount(), request.phoneNumber());
        return ResponseEntity.ok(ApiResponse.success(
                "Wallet deposit initiated",
                new DepositResponse(
                        initiation.checkoutRequestId(),
                        initiation.merchantRequestId(),
                        initiation.amount(),
                        CURRENCY,
                        initiation.responseCode()),
                clock));
    }
}
