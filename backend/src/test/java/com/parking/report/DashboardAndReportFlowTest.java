package com.parking.report;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import java.util.LinkedHashMap;
import java.util.Map;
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
class DashboardAndReportFlowTest {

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

        admin = saveUser("Reports Admin", "phase7-admin@test.local", UserRole.ADMIN);
        attendant = saveUser("Reports Attendant", "phase7-attendant@test.local", UserRole.ATTENDANT);
        owner = saveUser("Reports Owner", "phase7-owner@test.local", UserRole.OWNER);
    }

    @Test
    void revenueBucketsUseNairobiLocalBoundaries() throws Exception {
        String staffToken = login("phase7-attendant@test.local");
        String adminToken = login("phase7-admin@test.local");
        long lotId = createLot(adminToken, "Timezone Lot", 10);
        createPricingRule(adminToken, lotId);
        long vehicle = createVehicle(staffToken, owner.getUserId(), "KDC704D");
        long session = checkIn(staffToken, vehicle, lotId);
        quote(staffToken, session);
        cash(staffToken, session, 200);
        long paymentId = jdbcTemplate.queryForObject(
                "select payment_id from payments where session_id = ?", Long.class, session);
        jdbcTemplate.update(
                "update payments set paid_at = '2026-01-01 21:30:00' where payment_id = ?", paymentId);

        JsonNode report = data(mockMvc.perform(get(ApiPaths.BASE + "/reports/revenue")
                        .param("from", "2026-01-01T00:00:00Z")
                        .param("to", "2026-01-02T23:59:59Z")
                        .param("groupBy", "DAY")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(report.path("buckets").get(0).path("period").asText()).isEqualTo("2026-01-02");
        assertThat(report.path("from").asText()).endsWith("+03:00");
        assertThat(report.path("to").asText()).endsWith("+03:00");
    }

    @Test
    void dashboardSummaryReflectsPaymentsCapacityAndSessions() throws Exception {
        String staffToken = login("phase7-attendant@test.local");
        String adminToken = login("phase7-admin@test.local");
        long lotId = createLot(adminToken, "Dashboard Lot", 20);
        createPricingRule(adminToken, lotId);
        long firstVehicle = createVehicle(staffToken, owner.getUserId(), "KDC701A");
        long secondVehicle = createVehicle(staffToken, owner.getUserId(), "KDC702B");

        long completedSession = checkIn(staffToken, firstVehicle, lotId);
        quote(staffToken, completedSession);
        cash(staffToken, completedSession, 200);
        complete(staffToken, completedSession);
        checkIn(staffToken, secondVehicle, lotId);

        MvcResult result = mockMvc.perform(get(ApiPaths.BASE + "/dashboard/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalVehicles").value(2))
                .andExpect(jsonPath("$.data.totalCapacity").value(20))
                .andExpect(jsonPath("$.data.occupiedSpaces").value(1))
                .andExpect(jsonPath("$.data.availableSpaces").value(19))
                .andExpect(jsonPath("$.data.activeSessions").value(1))
                .andExpect(jsonPath("$.data.completedSessions").value(1))
                .andExpect(jsonPath("$.data.recentTransactions.length()").value(1))
                .andExpect(jsonPath("$.data.recentActivity.length()").value(2))
                .andReturn();

        JsonNode data = data(result);
        assertThat(data.path("dailyRevenue").decimalValue()).isEqualByComparingTo(BigDecimal.valueOf(200));
        assertThat(data.path("weeklyRevenue").decimalValue()).isEqualByComparingTo(BigDecimal.valueOf(200));
        assertThat(data.path("monthlyRevenue").decimalValue()).isEqualByComparingTo(BigDecimal.valueOf(200));
        assertThat(data.path("revenueByPaymentMethod").path("CASH").decimalValue())
                .isEqualByComparingTo(BigDecimal.valueOf(200));
    }

    @Test
    void revenueReportGroupsByPeriodAndHonorsFilters() throws Exception {
        String staffToken = login("phase7-attendant@test.local");
        String adminToken = login("phase7-admin@test.local");
        long lotId = createLot(adminToken, "Revenue Lot", 10);
        long otherLotId = createLot(adminToken, "Other Lot", 10);
        createPricingRule(adminToken, lotId);
        long vehicle = createVehicle(staffToken, owner.getUserId(), "KDC703C");
        long session = checkIn(staffToken, vehicle, lotId);
        quote(staffToken, session);
        cash(staffToken, session, 200);

        JsonNode day = data(mockMvc.perform(get(ApiPaths.BASE + "/reports/revenue")
                        .param("groupBy", "DAY")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.groupBy").value("DAY"))
                .andExpect(jsonPath("$.data.buckets.length()").value(1))
                .andExpect(jsonPath("$.data.successfulPayments").value(1))
                .andReturn());
        assertThat(day.path("totalRevenue").decimalValue()).isEqualByComparingTo(BigDecimal.valueOf(200));
        assertThat(day.path("buckets").get(0).path("amount").decimalValue())
                .isEqualByComparingTo(BigDecimal.valueOf(200));

        mockMvc.perform(get(ApiPaths.BASE + "/reports/revenue")
                        .param("groupBy", "WEEK")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.groupBy").value("WEEK"))
                .andExpect(jsonPath("$.data.buckets.length()").value(1));

        mockMvc.perform(get(ApiPaths.BASE + "/reports/revenue")
                        .param("groupBy", "MONTH")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.groupBy").value("MONTH"))
                .andExpect(jsonPath("$.data.buckets.length()").value(1));

        mockMvc.perform(get(ApiPaths.BASE + "/reports/revenue")
                        .param("groupBy", "HOUR")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));

        JsonNode mpesaOnly = data(mockMvc.perform(get(ApiPaths.BASE + "/reports/revenue")
                        .param("paymentMethod", "MPESA")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(mpesaOnly.path("totalRevenue").decimalValue()).isEqualByComparingTo(BigDecimal.ZERO);

        JsonNode otherLot = data(mockMvc.perform(get(ApiPaths.BASE + "/reports/revenue")
                        .param("lotId", String.valueOf(otherLotId))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(otherLot.path("totalRevenue").decimalValue()).isEqualByComparingTo(BigDecimal.ZERO);
    }

    @Test
    void sessionReportFiltersByStatusLotAndVehicleType() throws Exception {
        String staffToken = login("phase7-attendant@test.local");
        String adminToken = login("phase7-admin@test.local");
        long lotId = createLot(adminToken, "Session Report Lot", 10);
        long otherLotId = createLot(adminToken, "Other Lot", 10);
        createPricingRule(adminToken, lotId);
        createPricingRuleForType(adminToken, otherLotId, VehicleType.SUV);
        long sedan = createVehicle(staffToken, owner.getUserId(), "KDC704D");
        long suv = createVehicleWithType(staffToken, owner.getUserId(), "KDC705E", VehicleType.SUV);

        long completed = checkIn(staffToken, sedan, lotId);
        quote(staffToken, completed);
        cash(staffToken, completed, 200);
        complete(staffToken, completed);
        checkIn(staffToken, suv, otherLotId);

        mockMvc.perform(get(ApiPaths.BASE + "/reports/sessions")
                        .param("status", "COMPLETED")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalSessions").value(1))
                .andExpect(jsonPath("$.data.sessions[0].status").value("COMPLETED"));

        mockMvc.perform(get(ApiPaths.BASE + "/reports/sessions")
                        .param("lotId", String.valueOf(otherLotId))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalSessions").value(1));

        mockMvc.perform(get(ApiPaths.BASE + "/reports/sessions")
                        .param("vehicleType", "SEDAN")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalSessions").value(1));

        mockMvc.perform(get(ApiPaths.BASE + "/reports/sessions")
                        .param("vehicleType", "SUV")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalSessions").value(1));
    }

    @Test
    void paymentReportIncludesFailedAttemptsAndOutstandingBalances() throws Exception {
        String staffToken = login("phase7-attendant@test.local");
        String adminToken = login("phase7-admin@test.local");
        String ownerToken = login("phase7-owner@test.local");
        long lotId = createLot(adminToken, "Payment Report Lot", 10);
        createPricingRule(adminToken, lotId);
        long firstVehicle = createVehicle(staffToken, owner.getUserId(), "KDC706F");
        long secondVehicle = createVehicle(staffToken, owner.getUserId(), "KDC707G");

        long partialSession = checkIn(staffToken, firstVehicle, lotId);
        quote(staffToken, partialSession);
        cash(staffToken, partialSession, 50);

        long failedSession = checkIn(staffToken, secondVehicle, lotId);
        quote(staffToken, failedSession);
        String reference = initiateMpesa(ownerToken, failedSession);
        callback("phase7-failed-event", reference, "1", 200);

        JsonNode failedOnly = data(mockMvc.perform(get(ApiPaths.BASE + "/reports/payments")
                        .param("status", "FAILED")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalAttempts").value(1))
                .andReturn());
        assertThat(failedOnly.path("successfulAmount").decimalValue()).isEqualByComparingTo(BigDecimal.ZERO);

        JsonNode all = data(mockMvc.perform(get(ApiPaths.BASE + "/reports/payments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalAttempts").value(2))
                .andExpect(jsonPath("$.data.outstanding.length()").value(2))
                .andReturn());
        assertThat(all.path("successfulAmount").decimalValue()).isEqualByComparingTo(BigDecimal.valueOf(50));
        BigDecimal partialOutstanding = null;
        for (JsonNode entry : all.path("outstanding")) {
            if (entry.path("sessionId").asLong() == partialSession) {
                partialOutstanding = entry.path("outstandingAmount").decimalValue();
            }
        }
        assertThat(partialOutstanding).isEqualByComparingTo(BigDecimal.valueOf(150));
    }

    @Test
    void occupancyReportShowsPerLotCapacityAndCurrentUsage() throws Exception {
        String staffToken = login("phase7-attendant@test.local");
        String adminToken = login("phase7-admin@test.local");
        long lotId = createLot(adminToken, "Occupancy Lot", 12);
        long otherLotId = createLot(adminToken, "Idle Lot", 8);
        createPricingRule(adminToken, lotId);
        long vehicle = createVehicle(staffToken, owner.getUserId(), "KDC708H");
        checkIn(staffToken, vehicle, lotId);

        mockMvc.perform(get(ApiPaths.BASE + "/reports/occupancy")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalCapacity").value(20))
                .andExpect(jsonPath("$.data.occupiedNow").value(1))
                .andExpect(jsonPath("$.data.availableNow").value(19))
                .andExpect(jsonPath("$.data.lots.length()").value(2));

        mockMvc.perform(get(ApiPaths.BASE + "/reports/occupancy")
                        .param("lotId", String.valueOf(otherLotId))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.lots.length()").value(1))
                .andExpect(jsonPath("$.data.lots[0].occupiedNow").value(0))
                .andExpect(jsonPath("$.data.lots[0].sessionsInPeriod").value(0));
    }

    @Test
    void ownersCannotAccessDashboardOrReports() throws Exception {
        String ownerToken = login("phase7-owner@test.local");

        mockMvc.perform(get(ApiPaths.BASE + "/dashboard/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get(ApiPaths.BASE + "/reports/revenue")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get(ApiPaths.BASE + "/reports/payments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isForbidden());
    }

    private User saveUser(String fullName, String email, UserRole role) {
        return userRepository.saveAndFlush(new User(
                fullName, email, null, passwordEncoder.encode("Phase7Pass123!"), role, UserStatus.ACTIVE));
    }

    private String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest(email, "Phase7Pass123!"))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("token").asText();
    }

    private long createLot(String token, String name, int capacity) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/parking-lots")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateParkingLotRequest(
                                name, "Nairobi", capacity, ParkingLotStatus.ACTIVE))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("lotId").asLong();
    }

    private void createPricingRule(String token, long lotId) throws Exception {
        createPricingRuleForType(token, lotId, VehicleType.SEDAN);
    }

    private void createPricingRuleForType(String token, long lotId, VehicleType type) throws Exception {
        mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId,
                                type,
                                BigDecimal.valueOf(100),
                                10,
                                60,
                                Instant.now().minus(1, ChronoUnit.DAYS),
                                null,
                                PricingRuleStatus.ACTIVE))))
                .andExpect(status().isCreated());
    }

    private long createVehicle(String token, Long ownerId, String plate) throws Exception {
        return createVehicleWithType(token, ownerId, plate, VehicleType.SEDAN);
    }

    private long createVehicleWithType(String token, Long ownerId, String plate, VehicleType type)
            throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/vehicles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new CreateVehicleRequest(plate, type, "Toyota", "Vitz", ownerId))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("vehicleId").asLong();
    }

    private long checkIn(String token, long vehicleId, long lotId) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/sessions/check-in")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new CheckInRequest(vehicleId, lotId))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("session").path("sessionId").asLong();
    }

    private void quote(String token, long sessionId) throws Exception {
        jdbcTemplate.update(
                "update parking_sessions set entry_time = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 71 MINUTE) "
                        + "where session_id = ?",
                sessionId);
        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/checkout-quote")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.quotedFee").isNumber());
    }

    private void cash(String token, long sessionId, int amount) throws Exception {
        mockMvc.perform(post(ApiPaths.BASE + "/payments/cash")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId, "amount", amount))))
                .andExpect(status().isCreated());
    }

    private void complete(String token, long sessionId) throws Exception {
        mockMvc.perform(post(ApiPaths.BASE + "/sessions/" + sessionId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());
    }

    private String initiateMpesa(String token, long sessionId) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/payments/mpesa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sessionId", sessionId, "amount", 200,
                                "phoneNumber", "254712345678"))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("providerReference").asText();
    }

    private void callback(String eventId, String checkoutRequestId, String resultCode, int amount)
            throws Exception {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("providerEventId", eventId);
        payload.put("checkoutRequestId", checkoutRequestId);
        payload.put("merchantRequestId", "MERCHANT-" + eventId);
        payload.put("resultCode", resultCode);
        payload.put("resultDesc", "Callback from test");
        payload.put("amount", amount);

        mockMvc.perform(post(ApiPaths.BASE + "/payments/callback")
                        .header("X-Callback-Secret", CALLBACK_SECRET)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isOk());
    }

    private JsonNode data(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("data");
    }
}
