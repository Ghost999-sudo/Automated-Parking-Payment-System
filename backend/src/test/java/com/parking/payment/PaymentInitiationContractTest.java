package com.parking.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.parking.auth.dto.LoginRequest;
import com.parking.common.constants.ApiPaths;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import com.parking.parkinglot.dto.CreateParkingLotRequest;
import com.parking.parkinglot.entity.ParkingLotStatus;
import com.parking.payment.mpesa.MpesaGateway;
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
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PaymentInitiationContractTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private MpesaGateway mpesaGateway;

    private User owner;

    @BeforeEach
    void setUp() {
        jdbcTemplate.update("delete from payment_callbacks");
        jdbcTemplate.update("delete from wallet_deposit_requests");
        jdbcTemplate.update("delete from wallet_transactions");
        jdbcTemplate.update("delete from audit_logs");
        jdbcTemplate.update("delete from payments");
        jdbcTemplate.update("delete from ticket_events");
        jdbcTemplate.update("delete from parking_sessions");
        jdbcTemplate.update("delete from pricing_rules");
        vehicleRepository.deleteAll();
        jdbcTemplate.update("delete from parking_lots");
        jdbcTemplate.update("delete from wallets");
        userRepository.deleteAll();

        saveUser("Initiation Admin", "init-admin@test.local", UserRole.ADMIN);
        saveUser("Initiation Attendant", "init-attendant@test.local", UserRole.ATTENDANT);
        owner = saveUser("Initiation Owner", "init-owner@test.local", UserRole.OWNER);
    }

    @Test
    void successfulInitiationReturnsCreatedAndPending() throws Exception {
        long sessionId = quotedSession("KDI901A");
        when(mpesaGateway.stkPush(anyString(), any(BigDecimal.class), anyString(), anyString(), anyString()))
                .thenReturn(new MpesaGateway.StkPushResult(
                        "MERCHANT-OK", "CHECKOUT-OK", "0", "Accepted"));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + login("init-owner@test.local"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId,
                                "amount", 200,
                                "phoneNumber", "254712345678"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.paymentStatus").value("PENDING"))
                .andExpect(jsonPath("$.data.providerReference").value("CHECKOUT-OK"))
                .andExpect(jsonPath("$.message").value("M-Pesa payment request submitted"));
    }

    @Test
    void gatewayCallRunsOutsideADatabaseTransaction() throws Exception {
        long sessionId = quotedSession("KDI905E");
        when(mpesaGateway.stkPush(anyString(), any(BigDecimal.class), anyString(), anyString(), anyString()))
                .thenAnswer(invocation -> {
                    assertThat(TransactionSynchronizationManager.isActualTransactionActive()).isFalse();
                    return new MpesaGateway.StkPushResult(
                            "MERCHANT-OK", "CHECKOUT-TX", "0", "Accepted");
                });

        mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + login("init-owner@test.local"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId,
                                "amount", 200,
                                "phoneNumber", "254712345678"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.providerReference").value("CHECKOUT-TX"));
    }

    @Test
    void clientIdempotencyKeyReplaysTheOriginalPayment() throws Exception {
        long sessionId = quotedSession("KDI906F");
        when(mpesaGateway.stkPush(anyString(), any(BigDecimal.class), anyString(), anyString(), anyString()))
                .thenReturn(new MpesaGateway.StkPushResult(
                        "MERCHANT-OK", "CHECKOUT-IDEMPOTENT", "0", "Accepted"));
        String token = login("init-owner@test.local");
        String body = objectMapper.writeValueAsString(Map.of(
                "sessionId", sessionId, "amount", 200, "phoneNumber", "254712345678"));

        MvcResult first = mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header("Idempotency-Key", "checkout-abc")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        long paymentId = objectMapper.readTree(first.getResponse().getContentAsString())
                .path("data").path("paymentId").asLong();

        mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header("Idempotency-Key", "checkout-abc")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.paymentId").value(paymentId));

        verify(mpesaGateway, times(1)).stkPush(
                anyString(), any(BigDecimal.class), anyString(), anyString(), anyString());
    }

    @Test
    void reusedIdempotencyKeyWithDifferentAmountReturnsConflict() throws Exception {
        long sessionId = quotedSession("KDI907G");
        when(mpesaGateway.stkPush(anyString(), any(BigDecimal.class), anyString(), anyString(), anyString()))
                .thenReturn(new MpesaGateway.StkPushResult(
                        "MERCHANT-OK", "CHECKOUT-CONFLICT", "0", "Accepted"));
        String token = login("init-owner@test.local");

        mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header("Idempotency-Key", "checkout-conflict")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId, "amount", 200, "phoneNumber", "254712345678"))))
                .andExpect(status().isCreated());

        mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header("Idempotency-Key", "checkout-conflict")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId, "amount", 100, "phoneNumber", "254712345678"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("PAYMENT_IDEMPOTENCY_CONFLICT"));
    }

    @Test
    void rejectedInitiationReturnsBadGatewayAndPreservesFailedPayment() throws Exception {
        long sessionId = quotedSession("KDI902B");
        when(mpesaGateway.stkPush(anyString(), any(BigDecimal.class), anyString(), anyString(), anyString()))
                .thenReturn(new MpesaGateway.StkPushResult(
                        "MERCHANT-REJECT", "CHECKOUT-REJECT", "1", "Rejected by provider"));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + login("init-owner@test.local"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId,
                                "amount", 200,
                                "phoneNumber", "254712345678"))))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.errorCode").value("PAYMENT_INITIATION_FAILED"));

        assertFailedPaymentExists(sessionId);
    }

    @Test
    void timeoutReturnsBadGatewayAndPreservesFailedPayment() throws Exception {
        long sessionId = quotedSession("KDI903C");
        when(mpesaGateway.stkPush(anyString(), any(BigDecimal.class), anyString(), anyString(), anyString()))
                .thenThrow(new ApiException(
                        HttpStatus.GATEWAY_TIMEOUT,
                        ErrorCode.PAYMENT_INITIATION_FAILED.code(),
                        "Provider timed out"));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + login("init-owner@test.local"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId,
                                "amount", 200,
                                "phoneNumber", "254712345678"))))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.errorCode").value("PAYMENT_INITIATION_FAILED"));

        assertFailedPaymentExists(sessionId);
    }

    @Test
    void providerErrorReturnsBadGatewayAndPreservesFailedPayment() throws Exception {
        long sessionId = quotedSession("KDI904D");
        when(mpesaGateway.stkPush(anyString(), any(BigDecimal.class), anyString(), anyString(), anyString()))
                .thenThrow(new IllegalStateException("Provider unavailable"));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + login("init-owner@test.local"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId,
                                "amount", 200,
                                "phoneNumber", "254712345678"))))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.errorCode").value("PAYMENT_INITIATION_FAILED"));

        assertFailedPaymentExists(sessionId);
    }

    private void assertFailedPaymentExists(long sessionId) throws Exception {
        mockMvc.perform(get(ApiPaths.BASE + "/payments")
                        .param("sessionId", String.valueOf(sessionId))
                        .param("status", "FAILED")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + login("init-owner@test.local")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));
    }

    private User saveUser(String fullName, String email, UserRole role) {
        return userRepository.saveAndFlush(new User(
                fullName, email, null, passwordEncoder.encode("InitPass123!"), role, UserStatus.ACTIVE));
    }

    private String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest(email, "InitPass123!"))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("token").asText();
    }

    private long quotedSession(String plate) throws Exception {
        String adminToken = login("init-admin@test.local");
        String staffToken = login("init-attendant@test.local");
        MvcResult lotResult = mockMvc.perform(post(ApiPaths.BASE + "/parking-lots")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateParkingLotRequest(
                                "Initiation Lot", "Nairobi", 20, ParkingLotStatus.ACTIVE))))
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
                                plate, VehicleType.SEDAN, "Toyota", "Vitz", owner.getUserId()))))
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
                .andExpect(status().isOk());
        return sessionId;
    }
}
