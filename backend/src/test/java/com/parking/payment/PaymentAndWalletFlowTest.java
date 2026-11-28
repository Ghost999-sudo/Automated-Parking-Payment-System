package com.parking.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.parking.audit.repository.AuditLogRepository;
import com.parking.auth.dto.LoginRequest;
import com.parking.common.constants.ApiPaths;
import com.parking.parkinglot.dto.CreateParkingLotRequest;
import com.parking.parkinglot.entity.ParkingLotStatus;
import com.parking.pricing.dto.CreatePricingRuleRequest;
import com.parking.pricing.entity.PricingRuleStatus;
import com.parking.session.dto.CheckInRequest;
import com.parking.user.entity.User;
import com.parking.user.entity.UserRole;
import com.parking.user.entity.UserStatus;
import com.parking.user.repository.UserRepository;
import com.parking.vehicle.dto.CreateVehicleRequest;
import com.parking.vehicle.entity.VehicleType;
import com.parking.vehicle.repository.VehicleRepository;
import com.parking.wallet.repository.WalletRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PaymentAndWalletFlowTest {

    private static final String CALLBACK_SECRET = "phase6-callback-secret";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private WalletRepository walletRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private User admin;
    private User attendant;
    private User owner;
    private User otherOwner;

    @BeforeEach
    void setUp() {
        jdbcTemplate.update("delete from payment_callbacks");
        jdbcTemplate.update("delete from wallet_deposit_requests");
        jdbcTemplate.update("delete from wallet_transactions");
        jdbcTemplate.update("delete from payments");
        jdbcTemplate.update("delete from ticket_events");
        jdbcTemplate.update("delete from parking_sessions");
        jdbcTemplate.update("delete from pricing_rules");
        auditLogRepository.deleteAll();
        walletRepository.deleteAll();
        vehicleRepository.deleteAll();
        jdbcTemplate.update("delete from parking_lots");
        userRepository.deleteAll();

        admin = saveUser("Payments Admin", "phase6-admin@test.local", UserRole.ADMIN);
        attendant = saveUser("Payments Attendant", "phase6-attendant@test.local", UserRole.ATTENDANT);
        owner = saveUser("Payments Owner", "phase6-owner@test.local", UserRole.OWNER);
        otherOwner = saveUser("Payments Other Owner", "phase6-other-owner@test.local", UserRole.OWNER);
    }

    @Test
    void cashPaymentRecordsAttendantAndPermitsCompletion() throws Exception {
        String staffToken = login("phase6-attendant@test.local");
        long sessionId = quotedSession(staffToken, owner.getUserId(), "KDC901A");

        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId, "amount", 200))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.paymentStatus").value("SUCCESS"))
                .andExpect(jsonPath("$.data.paymentMethod").value("CASH"))
                .andExpect(jsonPath("$.data.initiatedBy").value(attendant.getUserId()))
                .andExpect(jsonPath("$.data.receiptNumber").isString())
                .andReturn();
        long paymentId = objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("paymentId").asLong();

        mockMvc.perform(get(ApiPaths.BASE + "/payments/" + paymentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sessionId").value(sessionId));

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId, "amount", 50))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("INVALID_SESSION_STATUS"));
    }

    @Test
    void cashPaymentAmountContractHandlesOmittedAndInvalidValues() throws Exception {
        String staffToken = login("phase6-attendant@test.local");
        long omittedSession = quotedSession(staffToken, owner.getUserId(), "KDC910Q");
        long validationSession = quotedSession(staffToken, owner.getUserId(), "KDC911R");

        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sessionId", omittedSession))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.amount").value(200))
                .andExpect(jsonPath("$.data.paymentStatus").value("SUCCESS"));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", validationSession, "amount", 0))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", validationSession, "amount", -50))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", validationSession, "amount", 201))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("PAYMENT_AMOUNT_EXCEEDS_DUE"));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", validationSession, "amount", 50))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.amount").value(50));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sessionId", validationSession))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.amount").value(150));
    }

    @Test
    void walletDepositAndParkingDeductionKeepLedgerConsistent() throws Exception {
        String ownerToken = login("phase6-owner@test.local");
        String staffToken = login("phase6-attendant@test.local");

        assertThat(walletBalance(ownerToken)).isEqualByComparingTo(BigDecimal.ZERO);

        MvcResult deposit = mockMvc.perform(post(ApiPaths.BASE + "/wallet/deposit")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 500, "phoneNumber", "254712345678"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.checkoutRequestId").isString())
                .andReturn();
        String checkoutRequestId = objectMapper.readTree(deposit.getResponse().getContentAsString())
                .path("data").path("checkoutRequestId").asText();

        callback("dep-1", checkoutRequestId, "0", 500, "WALLET-" + owner.getUserId(), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.processingStatus").value("PROCESSED"));

        assertThat(walletBalance(ownerToken)).isEqualByComparingTo(BigDecimal.valueOf(500));

        long sessionId = quotedSession(staffToken, owner.getUserId(), "KDC902B");
        mockMvc.perform(post(ApiPaths.BASE + "/payments/wallet")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sessionId", sessionId))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.paymentStatus").value("SUCCESS"))
                .andExpect(jsonPath("$.data.paymentMethod").value("WALLET"));

        assertThat(walletBalance(ownerToken)).isEqualByComparingTo(BigDecimal.valueOf(300));

        MvcResult transactions = mockMvc.perform(get(ApiPaths.BASE + "/wallet/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Total-Count", "2"))
                .andExpect(jsonPath("$.data.length()").value(2))
                .andReturn();
        JsonNode entries = objectMapper.readTree(transactions.getResponse().getContentAsString())
                .path("data");
        assertThat(entries.size()).isEqualTo(2);
        for (JsonNode entry : entries) {
            String type = entry.path("transactionType").asText();
            BigDecimal balanceAfter = entry.path("balanceAfter").decimalValue();
            if ("DEPOSIT".equals(type)) {
                assertThat(balanceAfter).isEqualByComparingTo(BigDecimal.valueOf(500));
            } else {
                assertThat(type).isEqualTo("PARKING_DEDUCTION");
                assertThat(balanceAfter).isEqualByComparingTo(BigDecimal.valueOf(300));
            }
        }

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk());
    }

    @Test
    void insufficientWalletBalancePreventsPayment() throws Exception {
        String ownerToken = login("phase6-owner@test.local");
        String staffToken = login("phase6-attendant@test.local");
        long sessionId = quotedSession(staffToken, owner.getUserId(), "KDC903C");

        mockMvc.perform(post(ApiPaths.BASE + "/payments/wallet")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sessionId", sessionId))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("INSUFFICIENT_WALLET_BALANCE"));

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("PAYMENT_REQUIRED"));
    }

    @Test
    void failedMpesaCallbackCannotCompleteSessionButVerifiedCallbackCan() throws Exception {
        String ownerToken = login("phase6-owner@test.local");
        String staffToken = login("phase6-attendant@test.local");
        long sessionId = quotedSession(staffToken, owner.getUserId(), "KDC904D");

        String firstReference = initiateMpesa(ownerToken, sessionId, "mp-fail");
        callback("mp-fail-event", firstReference, "1", 200, null, "FAIL-1")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.processingStatus").value("PROCESSED"));

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("PAYMENT_REQUIRED"));

        String secondReference = initiateMpesa(ownerToken, sessionId, "mp-success");
        callback("mp-success-event", secondReference, "0", 200, null, "MPESA-RECEIPT-1")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.processingStatus").value("PROCESSED"));

        callback("mp-success-event", secondReference, "0", 200, null, "MPESA-RECEIPT-1")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.message").value("Duplicate callback ignored"));

        mockMvc.perform(get(ApiPaths.BASE + "/payments")
                        .param("sessionId", String.valueOf(sessionId))
                        .param("status", "SUCCESS")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Total-Count", "1"))
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].receiptNumber").value("MPESA-RECEIPT-1"));

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));
    }

    @Test
    void callbackAmountMismatchDoesNotMarkPaymentSuccessful() throws Exception {
        String ownerToken = login("phase6-owner@test.local");
        String staffToken = login("phase6-attendant@test.local");
        long sessionId = quotedSession(staffToken, owner.getUserId(), "KDC905E");
        String reference = initiateMpesa(ownerToken, sessionId, "mp-mismatch");

        callback("mp-mismatch-event", reference, "0", 100, null, "MPESA-RECEIPT-2")
                .andExpect(status().isOk());

        mockMvc.perform(get(ApiPaths.BASE + "/payments")
                        .param("sessionId", String.valueOf(sessionId))
                        .param("status", "FAILED")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("PAYMENT_REQUIRED"));
    }

    @Test
    void successfulAttemptsCannotExceedTheAmountDue() throws Exception {
        String ownerToken = login("phase6-owner@test.local");
        String staffToken = login("phase6-attendant@test.local");
        long sessionId = quotedSession(staffToken, owner.getUserId(), "KDC907G");

        String firstReference = initiateMpesa(ownerToken, sessionId, "cap-1");
        String secondReference = initiateMpesa(ownerToken, sessionId, "cap-2");
        callback("cap-event-1", firstReference, "0", 200, null, "CAP-RECEIPT-1")
                .andExpect(status().isOk());
        callback("cap-event-2", secondReference, "0", 200, null, "CAP-RECEIPT-2")
                .andExpect(status().isOk());

        mockMvc.perform(get(ApiPaths.BASE + "/payments")
                        .param("sessionId", String.valueOf(sessionId))
                        .param("status", "SUCCESS")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk());
    }

    @Test
    void callbacksRejectQueryStringSecret() throws Exception {
        mockMvc.perform(post(ApiPaths.BASE + "/payments/callback")
                        .param("secret", CALLBACK_SECRET)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "providerEventId", "evt-query-secret", "checkoutRequestId", "SIM-x",
                                "resultCode", "0", "amount", 100))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("INVALID_CALLBACK"));
    }

    @Test
    void callbacksRequireSharedSecret() throws Exception {
        mockMvc.perform(post(ApiPaths.BASE + "/payments/callback")
                        .header("X-Callback-Secret", "wrong-secret")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "providerEventId", "evt-secret", "checkoutRequestId", "SIM-x",
                                "resultCode", "0", "amount", 100))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("INVALID_CALLBACK"));
    }

    @Test
    void ownerCannotSeeAnotherOwnersPaymentsAndCannotRecordCash() throws Exception {
        String staffToken = login("phase6-attendant@test.local");
        String ownerToken = login("phase6-owner@test.local");
        String otherOwnerToken = login("phase6-other-owner@test.local");
        long sessionId = quotedSession(staffToken, owner.getUserId(), "KDC906F");

        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId, "amount", 200))))
                .andExpect(status().isCreated())
                .andReturn();
        long paymentId = objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("paymentId").asLong();

        mockMvc.perform(get(ApiPaths.BASE + "/payments/" + paymentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherOwnerToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("PAYMENT_NOT_FOUND"));

        mockMvc.perform(get(ApiPaths.BASE + "/payments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherOwnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(0));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId, "amount", 50))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post(ApiPaths.BASE + "/payments/wallet")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sessionId", sessionId))))
                .andExpect(status().isForbidden());
    }

    @Test
    void concurrentCashPaymentsCannotExceedTheAmountDue() throws Exception {
        String staffToken = login("phase6-attendant@test.local");
        long sessionId = quotedSession(staffToken, owner.getUserId(), "KDC908H");
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);

        try {
            Callable<Integer> pay = () -> {
                start.await();
                return mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                                .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of(
                                        "sessionId", sessionId, "amount", 200))))
                        .andReturn().getResponse().getStatus();
            };
            Future<Integer> first = pool.submit(pay);
            Future<Integer> second = pool.submit(pay);
            start.countDown();

            assertThat(List.of(
                            first.get(30, TimeUnit.SECONDS),
                            second.get(30, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(201, 409);
        } finally {
            pool.shutdownNow();
        }

        mockMvc.perform(get(ApiPaths.BASE + "/payments")
                        .param("sessionId", String.valueOf(sessionId))
                        .param("status", "SUCCESS")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));
    }

    @Test
    void concurrentDuplicateCallbacksAreProcessedOnce() throws Exception {
        String ownerToken = login("phase6-owner@test.local");
        String staffToken = login("phase6-attendant@test.local");
        long sessionId = quotedSession(staffToken, owner.getUserId(), "KDC909J");
        String reference = initiateMpesa(ownerToken, sessionId, "dup-callback");

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        List<String> messages = new ArrayList<>();

        try {
            Callable<String> send = () -> {
                start.await();
                String body = callback("dup-callback-event", reference, "0", 200, null, "DUP-RECEIPT")
                        .andReturn().getResponse().getContentAsString();
                return objectMapper.readTree(body).path("data").path("message").asText();
            };
            Future<String> first = pool.submit(send);
            Future<String> second = pool.submit(send);
            start.countDown();
            messages.add(first.get(30, TimeUnit.SECONDS));
            messages.add(second.get(30, TimeUnit.SECONDS));
        } finally {
            pool.shutdownNow();
        }

        assertThat(messages).contains("Duplicate callback ignored");
        Integer callbackCount = jdbcTemplate.queryForObject(
                "select count(*) from payment_callbacks where provider_event_id = ?",
                Integer.class,
                "dup-callback-event");
        assertThat(callbackCount).isEqualTo(1);

        mockMvc.perform(get(ApiPaths.BASE + "/payments")
                        .param("sessionId", String.valueOf(sessionId))
                        .param("status", "SUCCESS")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));
    }

    @Test
    void walletDepositCreditsOnlyTheInitiatedAmountAndOwner() throws Exception {
        String ownerToken = login("phase6-owner@test.local");
        String otherOwnerToken = login("phase6-other-owner@test.local");

        String wrongAmountReference = initiateDeposit(ownerToken, "deposit-wrong-amount", 500);
        callback("deposit-wrong-amount-event", wrongAmountReference, "0", 900,
                        "WALLET-" + owner.getUserId(), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.processingStatus").value("FAILED"));
        assertThat(walletBalance(ownerToken)).isEqualByComparingTo(BigDecimal.ZERO);

        String wrongOwnerReference = initiateDeposit(ownerToken, "deposit-wrong-owner", 500);
        callback("deposit-wrong-owner-event", wrongOwnerReference, "0", 500,
                        "WALLET-" + otherOwner.getUserId(), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.processingStatus").value("FAILED"));
        assertThat(walletBalance(ownerToken)).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(walletBalance(otherOwnerToken)).isEqualByComparingTo(BigDecimal.ZERO);

        String validReference = initiateDeposit(ownerToken, "deposit-valid", 500);
        callback("deposit-valid-event", validReference, "0", 500,
                        "WALLET-" + owner.getUserId(), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.processingStatus").value("PROCESSED"));
        assertThat(walletBalance(ownerToken)).isEqualByComparingTo(BigDecimal.valueOf(500));
    }

    private BigDecimal walletBalance(String token) throws Exception {
        MvcResult result = mockMvc.perform(get(ApiPaths.BASE + "/wallet")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("balance").decimalValue();
    }

    private User saveUser(String fullName, String email, UserRole role) {
        return userRepository.saveAndFlush(new User(
                fullName, email, null, passwordEncoder.encode("Phase6Pass123!"), role, UserStatus.ACTIVE));
    }

    private String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest(email, "Phase6Pass123!"))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("token").asText();
    }

    private long quotedSession(String staffToken, Long vehicleOwnerId, String plate) throws Exception {
        String adminToken = login("phase6-admin@test.local");
        MvcResult lotResult = mockMvc.perform(post(ApiPaths.BASE + "/parking-lots")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateParkingLotRequest(
                                "Payments Lot", "Nairobi", 20, ParkingLotStatus.ACTIVE))))
                .andExpect(status().isCreated())
                .andReturn();
        long lotId = objectMapper.readTree(lotResult.getResponse().getContentAsString())
                .path("data").path("lotId").asLong();

        mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId,
                                VehicleType.SEDAN,
                                BigDecimal.valueOf(100),
                                10,
                                60,
                                Instant.now().minus(1, ChronoUnit.DAYS),
                                null,
                                PricingRuleStatus.ACTIVE))))
                .andExpect(status().isCreated());

        MvcResult vehicleResult = mockMvc.perform(post(ApiPaths.BASE + "/vehicles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateVehicleRequest(
                                plate, VehicleType.SEDAN, "Toyota", "Vitz", vehicleOwnerId))))
                .andExpect(status().isCreated())
                .andReturn();
        long vehicleId = objectMapper.readTree(vehicleResult.getResponse().getContentAsString())
                .path("data").path("vehicleId").asLong();

        MvcResult checkIn = mockMvc.perform(post(ApiPaths.BASE + "/sessions/check-in")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CheckInRequest(vehicleId, lotId))))
                .andExpect(status().isCreated())
                .andReturn();
        long sessionId = objectMapper.readTree(checkIn.getResponse().getContentAsString())
                .path("data").path("session").path("sessionId").asLong();

        jdbcTemplate.update(
                "update parking_sessions set entry_time = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 71 MINUTE) "
                        + "where session_id = ?",
                sessionId);
        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/checkout-quote")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.quotedFee").isNumber());
        return sessionId;
    }

    private String initiateDeposit(String token, String idempotencyHint, int amount) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/wallet/deposit")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", amount, "phoneNumber", "254712345678"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.checkoutRequestId").isString())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("checkoutRequestId").asText();
    }

    private String initiateMpesa(String token, long sessionId, String idempotencyHint) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId, "amount", 200,
                                "phoneNumber", "254712345678"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.paymentStatus").value("PENDING"))
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("providerReference").asText();
    }

    private org.springframework.test.web.servlet.ResultActions callback(
            String eventId,
            String checkoutRequestId,
            String resultCode,
            int amount,
            String accountReference,
            String receiptNumber) throws Exception {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("providerEventId", eventId);
        payload.put("checkoutRequestId", checkoutRequestId);
        payload.put("merchantRequestId", "MERCHANT-" + eventId);
        payload.put("resultCode", resultCode);
        payload.put("resultDesc", "Callback from test");
        payload.put("amount", amount);
        payload.put("accountReference", accountReference);
        payload.put("mpesaReceiptNumber", receiptNumber);

        return mockMvc.perform(post(ApiPaths.BASE + "/payments/callback")
                .header("X-Callback-Secret", CALLBACK_SECRET)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload)));
    }
}
