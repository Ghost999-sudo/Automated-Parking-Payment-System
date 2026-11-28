package com.parking.session;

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
import com.parking.ticket.dto.GenerateTicketRequest;
import com.parking.ticket.entity.TicketEventType;
import com.parking.ticket.repository.TicketEventRepository;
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
class ParkingSessionAndTicketFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private TicketEventRepository ticketEventRepository;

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
        vehicleRepository.deleteAll();
        jdbcTemplate.update("delete from parking_lots");
        jdbcTemplate.update("delete from wallets");
        auditLogRepository.deleteAll();
        userRepository.deleteAll();

        admin = saveUser("Phase5 Admin", "phase5-admin@test.local", UserRole.ADMIN);
        attendant = saveUser("Phase5 Attendant", "phase5-attendant@test.local", UserRole.ATTENDANT);
        owner = saveUser("Phase5 Owner", "phase5-owner@test.local", UserRole.OWNER);
        otherOwner = saveUser("Phase5 Other Owner", "phase5-other-owner@test.local", UserRole.OWNER);
    }

    @Test
    void attendantChecksInVehicleAndReceivesTicket() throws Exception {
        String token = login("phase5-attendant@test.local");
        long lotId = createLot(token, "Check-in Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(token, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicleId = registerVehicle(token, "KDA901A", owner.getUserId());

        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/sessions/check-in")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new com.parking.session.dto.CheckInRequest(
                                vehicleId, lotId))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.session.status").value("ACTIVE"))
                .andExpect(jsonPath("$.data.session.plateNumber").value("KDA901A"))
                .andExpect(jsonPath("$.data.session.lotName").value("Check-in Lot"))
                .andExpect(jsonPath("$.data.session.hourlyRateSnapshot").isNumber())
                .andExpect(jsonPath("$.data.ticketToken").isString())
                .andExpect(jsonPath("$.data.qrCodeDataUri").value(
                        org.hamcrest.Matchers.startsWith("data:image/png;base64,")))
                .andReturn();

        JsonNode data = objectMapper.readTree(result.getResponse().getContentAsString()).path("data");
        assertThat(data.path("ticketToken").asText()).isNotBlank();
        assertThat(ticketEventRepository.count()).isEqualTo(1);
        assertThat(ticketEventRepository.findAll().get(0).getEventType())
                .isEqualTo(TicketEventType.GENERATED);
        assertThat(auditLogRepository.count()).isPositive();
    }

    @Test
    void vehicleCannotHaveMultipleActiveSessionsAtSameFacility() throws Exception {
        String token = login("phase5-attendant@test.local");
        long lotId = createLot(token, "Single Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(token, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicleId = registerVehicle(token, "KDA902B", owner.getUserId());
        checkIn(token, vehicleId, lotId);

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/check-in")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new com.parking.session.dto.CheckInRequest(vehicleId, lotId))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("ACTIVE_SESSION_EXISTS"));
    }

    @Test
    void fullFacilityRejectsNewEntries() throws Exception {
        String token = login("phase5-attendant@test.local");
        long lotId = createLot(token, "Tiny Lot", 1, ParkingLotStatus.ACTIVE);
        createRule(token, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicle1 = registerVehicle(token, "KDA903C", owner.getUserId());
        long vehicle2 = registerVehicle(token, "KDA904D", otherOwner.getUserId());
        checkIn(token, vehicle1, lotId);

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/check-in")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new com.parking.session.dto.CheckInRequest(vehicle2, lotId))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("PARKING_LOT_FULL"));
    }

    @Test
    void inactiveFacilityAndMissingPricingRuleRejectCheckIn() throws Exception {
        String token = login("phase5-attendant@test.local");
        long inactiveLot = createLot(token, "Closed Lot", 10, ParkingLotStatus.INACTIVE);
        long activeLot = createLot(token, "Open Lot", 10, ParkingLotStatus.ACTIVE);
        long vehicleId = registerVehicle(token, "KDA905E", owner.getUserId());

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/check-in")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new com.parking.session.dto.CheckInRequest(vehicleId, inactiveLot))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("PARKING_LOT_INACTIVE"));

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/check-in")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new com.parking.session.dto.CheckInRequest(vehicleId, activeLot))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.errorCode").value("NO_PRICING_RULE"));
    }

    @Test
    void checkoutQuoteFollowsPricingPolicyAndCompletionLocksSession() throws Exception {
        String token = login("phase5-attendant@test.local");
        long lotId = createLot(token, "Billing Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(token, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicleId = registerVehicle(token, "KDA906F", owner.getUserId());
        JsonNode checkIn = checkIn(token, vehicleId, lotId);
        long sessionId = checkIn.path("session").path("sessionId").asLong();

        jdbcTemplate.update(
                "update parking_sessions set entry_time = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 71 MINUTE) "
                        + "where session_id = ?",
                sessionId);

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/checkout-quote")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.billableMinutes").value(61))
                .andExpect(jsonPath("$.data.billableUnits").value(2))
                .andExpect(jsonPath("$.data.quotedFee").isNumber())
                .andExpect(jsonPath("$.data.sessionStatus").value("AWAITING_PAYMENT"));

        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new com.parking.payment.dto.RecordCashPaymentRequest(
                                        sessionId, BigDecimal.valueOf(200)))))
                .andExpect(status().isCreated());

        MvcResult completed = mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"))
                .andExpect(jsonPath("$.data.exitTime").isNotEmpty())
                .andReturn();

        JsonNode session = objectMapper.readTree(completed.getResponse().getContentAsString()).path("data");
        assertThat(session.path("calculatedFee").decimalValue())
                .isEqualByComparingTo(BigDecimal.valueOf(200));

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/checkout-quote")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("INVALID_SESSION_STATUS"));
    }

    @Test
    void quoteChargesProratedStartedBillingBlocks() throws Exception {
        String staffToken = login("phase5-attendant@test.local");
        long lotId = createLot(staffToken, "Increment Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(staffToken, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 0, 15);
        long vehicleId = registerVehicle(staffToken, "KDA915Q", owner.getUserId());
        long sessionId = checkIn(staffToken, vehicleId, lotId)
                .path("session").path("sessionId").asLong();
        jdbcTemplate.update(
                "update parking_sessions set entry_time = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 16 MINUTE) "
                        + "where session_id = ?",
                sessionId);

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/checkout-quote")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.billableMinutes").value(16))
                .andExpect(jsonPath("$.data.billingIncrementMinutes").value(15))
                .andExpect(jsonPath("$.data.billableUnits").value(2))
                .andExpect(jsonPath("$.data.quotedFee").value(50));
    }

    @Test
    void quoteHandlesMultiDayParkingWithZeroGrace() throws Exception {
        String staffToken = login("phase5-attendant@test.local");
        long lotId = createLot(staffToken, "Multi Day Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(staffToken, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 0, 60);
        long vehicleId = registerVehicle(staffToken, "KDA917S", owner.getUserId());
        long sessionId = checkIn(staffToken, vehicleId, lotId)
                .path("session").path("sessionId").asLong();
        jdbcTemplate.update(
                "update parking_sessions set entry_time = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 25 HOUR) "
                        + "where session_id = ?",
                sessionId);

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/checkout-quote")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.gracePeriodMinutes").value(0))
                .andExpect(jsonPath("$.data.billableMinutes").value(1500))
                .andExpect(jsonPath("$.data.billableUnits").value(25))
                .andExpect(jsonPath("$.data.quotedFee").value(2500));
    }

    @Test
    void ownerEstimateIsReadOnlyAndOwnerScoped() throws Exception {
        String staffToken = login("phase5-attendant@test.local");
        long lotId = createLot(staffToken, "Estimate Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(staffToken, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicleId = registerVehicle(staffToken, "KDA916R", owner.getUserId());
        long sessionId = checkIn(staffToken, vehicleId, lotId)
                .path("session").path("sessionId").asLong();
        jdbcTemplate.update(
                "update parking_sessions set entry_time = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 71 MINUTE) "
                        + "where session_id = ?",
                sessionId);

        String ownerToken = login("phase5-owner@test.local");
        mockMvc.perform(get(ApiPaths.BASE + "/sessions/" + sessionId + "/estimate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sessionId").value(sessionId))
                .andExpect(jsonPath("$.data.quotedFee").value(200))
                .andExpect(jsonPath("$.data.sessionStatus").value("ACTIVE"));

        String otherOwnerToken = login("phase5-other-owner@test.local");
        mockMvc.perform(get(ApiPaths.BASE + "/sessions/" + sessionId + "/estimate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherOwnerToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("SESSION_NOT_FOUND"));

        mockMvc.perform(get(ApiPaths.BASE + "/sessions/" + sessionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));
    }

    @Test
    void concurrentCompletionCannotCompleteSessionTwice() throws Exception {
        String token = login("phase5-attendant@test.local");
        long lotId = createLot(token, "Concurrent Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(token, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicleId = registerVehicle(token, "KDA911M", owner.getUserId());
        JsonNode checkIn = checkIn(token, vehicleId, lotId);
        long sessionId = checkIn.path("session").path("sessionId").asLong();

        jdbcTemplate.update(
                "update parking_sessions set entry_time = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 71 MINUTE) "
                        + "where session_id = ?",
                sessionId);
        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/checkout-quote")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new com.parking.payment.dto.RecordCashPaymentRequest(
                                        sessionId, BigDecimal.valueOf(200)))))
                .andExpect(status().isCreated());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        try {
            Callable<Integer> complete = () -> {
                start.await();
                return mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                        .andReturn().getResponse().getStatus();
            };
            Future<Integer> first = pool.submit(complete);
            Future<Integer> second = pool.submit(complete);
            start.countDown();

            assertThat(List.of(
                            first.get(30, TimeUnit.SECONDS),
                            second.get(30, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(200, 409);
        } finally {
            pool.shutdownNow();
        }

        mockMvc.perform(get(ApiPaths.BASE + "/sessions/" + sessionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));
    }

    @Test
    void ticketValidationRejectsInvalidAndInvalidatedTokens() throws Exception {
        String token = login("phase5-attendant@test.local");
        long lotId = createLot(token, "Ticket Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(token, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicleId = registerVehicle(token, "KDA907G", owner.getUserId());
        JsonNode checkIn = checkIn(token, vehicleId, lotId);
        long sessionId = checkIn.path("session").path("sessionId").asLong();
        String qrToken = checkIn.path("ticketToken").asText();

        mockMvc.perform(get(ApiPaths.BASE + "/tickets/validate/" + qrToken)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.valid").value(true))
                .andExpect(jsonPath("$.data.sessionId").value(sessionId));

        mockMvc.perform(post(ApiPaths.BASE + "/tickets/" + sessionId + "/invalidate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get(ApiPaths.BASE + "/tickets/validate/" + qrToken)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("INVALID_TICKET"));
    }

    @Test
    void ticketValidationAcceptsTokenInHeaderOrBody() throws Exception {
        String token = login("phase5-attendant@test.local");
        long lotId = createLot(token, "Validate Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(token, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicleId = registerVehicle(token, "KDA911L", owner.getUserId());
        JsonNode checkIn = checkIn(token, vehicleId, lotId);
        long sessionId = checkIn.path("session").path("sessionId").asLong();
        String qrToken = checkIn.path("ticketToken").asText();

        mockMvc.perform(post(ApiPaths.BASE + "/tickets/validate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header("X-Ticket-Token", qrToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.valid").value(true))
                .andExpect(jsonPath("$.data.sessionId").value(sessionId));

        mockMvc.perform(post(ApiPaths.BASE + "/tickets/validate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("token", qrToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.valid").value(true))
                .andExpect(jsonPath("$.data.sessionId").value(sessionId));

        mockMvc.perform(post(ApiPaths.BASE + "/tickets/validate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }

    @Test
    void reissuedTicketInvalidatesPreviousToken() throws Exception {
        String token = login("phase5-attendant@test.local");
        long lotId = createLot(token, "Reissue Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(token, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicleId = registerVehicle(token, "KDA908H", owner.getUserId());
        JsonNode checkIn = checkIn(token, vehicleId, lotId);
        long sessionId = checkIn.path("session").path("sessionId").asLong();
        String oldToken = checkIn.path("ticketToken").asText();

        MvcResult reissued = mockMvc.perform(post(ApiPaths.BASE + "/tickets/" + sessionId + "/reissue")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventType").value("REISSUED"))
                .andReturn();
        String newToken = objectMapper.readTree(reissued.getResponse().getContentAsString())
                .path("data").path("token").asText();
        assertThat(newToken).isNotEqualTo(oldToken);

        mockMvc.perform(get(ApiPaths.BASE + "/tickets/validate/" + oldToken)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("INVALID_TICKET"));

        mockMvc.perform(get(ApiPaths.BASE + "/tickets/validate/" + newToken)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sessionId").value(sessionId));

        assertThat(ticketEventRepository.findBySessionIdOrderByTicketEventId(sessionId))
                .extracting(event -> event.getEventType())
                .containsExactly(TicketEventType.GENERATED, TicketEventType.REISSUED);
    }

    @Test
    void completedTicketCannotBeReissued() throws Exception {
        String token = login("phase5-attendant@test.local");
        long lotId = createLot(token, "Locked Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(token, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicleId = registerVehicle(token, "KDA909J", owner.getUserId());
        JsonNode checkIn = checkIn(token, vehicleId, lotId);
        long sessionId = checkIn.path("session").path("sessionId").asLong();

        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/checkout-quote")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(post(ApiPaths.BASE + "/tickets/" + sessionId + "/reissue")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("INVALID_SESSION_STATUS"));
    }

    @Test
    void ownerOnlySeesOwnSessionsAndVehicleHistory() throws Exception {
        String attendantToken = login("phase5-attendant@test.local");
        long lotId = createLot(attendantToken, "Owner Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(attendantToken, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long vehicleId = registerVehicle(attendantToken, "KDA910K", owner.getUserId());
        JsonNode checkIn = checkIn(attendantToken, vehicleId, lotId);
        long sessionId = checkIn.path("session").path("sessionId").asLong();

        String ownerToken = login("phase5-owner@test.local");
        mockMvc.perform(get(ApiPaths.BASE + "/sessions/" + sessionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sessionId").value(sessionId));

        mockMvc.perform(get(ApiPaths.BASE + "/vehicles/" + vehicleId + "/sessions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));

        String otherOwnerToken = login("phase5-other-owner@test.local");
        mockMvc.perform(get(ApiPaths.BASE + "/sessions/" + sessionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherOwnerToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("SESSION_NOT_FOUND"));
    }

    @Test
    void ownersOnlySeeTheirOwnActiveSessionsWhileStaffSeeAll() throws Exception {
        String staffToken = login("phase5-attendant@test.local");
        long lotId = createLot(staffToken, "Active Scope Lot", 10, ParkingLotStatus.ACTIVE);
        createRule(staffToken, lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60);
        long ownerVehicle = registerVehicle(staffToken, "KDA912N", owner.getUserId());
        long otherVehicle = registerVehicle(staffToken, "KDA913P", otherOwner.getUserId());
        long ownerSession = checkIn(staffToken, ownerVehicle, lotId)
                .path("session").path("sessionId").asLong();
        long otherSession = checkIn(staffToken, otherVehicle, lotId)
                .path("session").path("sessionId").asLong();

        String ownerToken = login("phase5-owner@test.local");
        mockMvc.perform(get(ApiPaths.BASE + "/sessions/active")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Total-Count", "1"))
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].sessionId").value(ownerSession))
                .andExpect(jsonPath("$.data[0].vehicleId").value(ownerVehicle));

        String otherOwnerToken = login("phase5-other-owner@test.local");
        mockMvc.perform(get(ApiPaths.BASE + "/sessions/active")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherOwnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].sessionId").value(otherSession));

        String adminToken = login("phase5-admin@test.local");
        mockMvc.perform(get(ApiPaths.BASE + "/sessions/active")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2));
        mockMvc.perform(get(ApiPaths.BASE + "/sessions/active")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2));
    }

    private User saveUser(String fullName, String email, UserRole role) {
        return userRepository.saveAndFlush(new User(
                fullName,
                email,
                null,
                passwordEncoder.encode("Phase5Pass123!"),
                role,
                UserStatus.ACTIVE));
    }

    private String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest(email, "Phase5Pass123!"))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("token").asText();
    }

    private long createLot(String unusedToken, String name, int capacity, ParkingLotStatus status)
            throws Exception {
        String adminToken = login("phase5-admin@test.local");
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/parking-lots")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateParkingLotRequest(
                                name, "Nairobi", capacity, status))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("lotId").asLong();
    }

    private void createRule(
            String unusedToken,
            long lotId,
            VehicleType vehicleType,
            BigDecimal rate,
            int grace,
            int increment) throws Exception {
        String adminToken = login("phase5-admin@test.local");
        Instant from = Instant.now().minus(1, ChronoUnit.DAYS);
        mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId, vehicleType, rate, grace, increment,
                                from, null, PricingRuleStatus.ACTIVE))))
                .andExpect(status().isCreated());
    }

    private long registerVehicle(String token, String plate, Long ownerId) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/vehicles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateVehicleRequest(
                                plate, VehicleType.SEDAN, "Toyota", "Vitz", ownerId))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("vehicleId").asLong();
    }

    private JsonNode checkIn(String token, long vehicleId, long lotId) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/sessions/check-in")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new com.parking.session.dto.CheckInRequest(vehicleId, lotId))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("data");
    }
}
