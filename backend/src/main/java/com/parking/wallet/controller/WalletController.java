package com.parking.wallet.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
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
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Wallet", description = "OWNER only; all data is scoped to the authenticated owner")
@SecurityRequirement(name = "bearerAuth")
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

    /** Explicit provisioning endpoint; repeated calls are safe and return the existing wallet. */
    @PostMapping(ApiPaths.BASE + "/wallet/provision")
    public ResponseEntity<ApiResponse<WalletResponse>> provision() {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Wallet provisioned",
                walletService.getOrCreate(currentUserProvider.require().userId()),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/wallet")
    public ResponseEntity<ApiResponse<WalletResponse>> get() {
        return ResponseEntity.ok(ApiResponse.success(
                "Wallet retrieved",
                walletService.getOrCreate(currentUserProvider.require().userId()),
                clock));
    }

    @GetMapping(ApiPaths.BASE + "/wallet/transactions")
    public ResponseEntity<ApiResponse<List<WalletTransactionResponse>>> transactions(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        var pageable = com.parking.common.pagination.PageRequestParser.parse(
                page, size, sort, "createdAt", org.springframework.data.domain.Sort.Direction.DESC);
        var result = walletService.transactions(currentUserProvider.require().userId(), pageable);
        return ResponseEntity.ok()
                .headers(com.parking.common.pagination.PageHeaders.from(result))
                .body(ApiResponse.success("Wallet transactions retrieved", result.getContent(), clock));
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
