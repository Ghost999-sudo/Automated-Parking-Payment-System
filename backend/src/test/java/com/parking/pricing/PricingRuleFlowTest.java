package com.parking.pricing;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.parking.audit.repository.AuditLogRepository;
import com.parking.auth.dto.LoginRequest;
import com.parking.common.constants.ApiPaths;
import com.parking.parkinglot.dto.CreateParkingLotRequest;
import com.parking.parkinglot.entity.ParkingLotStatus;
import com.parking.parkinglot.repository.ParkingLotRepository;
import com.parking.pricing.dto.CreatePricingRuleRequest;
import com.parking.pricing.dto.PricingRuleStatusRequest;
import com.parking.pricing.dto.UpdatePricingRuleRequest;
import com.parking.pricing.entity.PricingRuleStatus;
import com.parking.pricing.repository.PricingRuleRepository;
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
class PricingRuleFlowTest {

    private static final Instant FROM = Instant.parse("2026-01-01T00:00:00Z");
    private static final Instant UNTIL = FROM.plus(30, ChronoUnit.DAYS);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private ParkingLotRepository parkingLotRepository;

    @Autowired
    private PricingRuleRepository pricingRuleRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private User admin;
    private User attendant;
    private User owner;
    private Long lotId;

    @BeforeEach
    void setUp() throws Exception {
        jdbcTemplate.update("delete from payment_callbacks");
        jdbcTemplate.update("delete from wallet_deposit_requests");
        jdbcTemplate.update("delete from wallet_transactions");
        jdbcTemplate.update("delete from payments");
        jdbcTemplate.update("delete from ticket_events");
        jdbcTemplate.update("delete from parking_sessions");
        jdbcTemplate.update("delete from wallets");
        auditLogRepository.deleteAll();
        pricingRuleRepository.deleteAll();
        vehicleRepository.deleteAll();
        parkingLotRepository.deleteAll();
        userRepository.deleteAll();

        admin = saveUser("Phase4 Admin", "phase4-admin@test.local", UserRole.ADMIN);
        attendant = saveUser("Phase4 Attendant", "phase4-attendant@test.local", UserRole.ATTENDANT);
        owner = saveUser("Phase4 Owner", "phase4-owner@test.local", UserRole.OWNER);
        lotId = createLot(login("phase4-admin@test.local"), 10);
    }

    @Test
    void adminCreatesPricingRule() throws Exception {
        String token = login("phase4-admin@test.local");

        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60,
                                FROM, null, PricingRuleStatus.ACTIVE))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.vehicleType").value("SEDAN"))
                .andExpect(jsonPath("$.data.hourlyRate").isNumber())
                .andExpect(jsonPath("$.data.gracePeriodMinutes").value(10))
                .andExpect(jsonPath("$.data.billingIncrementMinutes").value(60))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                .andReturn();

        String effectiveFrom = objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("effectiveFrom").asText();
        assertThat(effectiveFrom).startsWith("2026-01-01T03:00:00+03:00");
        assertThat(pricingRuleRepository.count()).isEqualTo(1);
        assertThat(auditLogRepository.count()).isPositive();
    }

    @Test
    void overlappingPeriodIsRejectedButAdjacentAndDifferentTypeAreAllowed() throws Exception {
        String token = login("phase4-admin@test.local");
        createRule(token, VehicleType.SEDAN, FROM, UNTIL);

        mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId, VehicleType.SEDAN, BigDecimal.valueOf(120), 10, 60,
                                FROM.plus(1, ChronoUnit.DAYS), UNTIL.plus(30, ChronoUnit.DAYS),
                                PricingRuleStatus.ACTIVE))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("PRICING_PERIOD_OVERLAP"));

        mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId, VehicleType.SEDAN, BigDecimal.valueOf(120), 10, 60,
                                UNTIL, UNTIL.plus(30, ChronoUnit.DAYS), PricingRuleStatus.ACTIVE))))
                .andExpect(status().isCreated());

        mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId, VehicleType.SUV, BigDecimal.valueOf(180), 10, 60,
                                FROM, UNTIL, PricingRuleStatus.ACTIVE))))
                .andExpect(status().isCreated());
    }

    @Test
    void invalidPeriodReturnsBadRequest() throws Exception {
        String token = login("phase4-admin@test.local");

        mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId, VehicleType.SEDAN, BigDecimal.valueOf(100), 10, 60,
                                UNTIL, FROM, PricingRuleStatus.ACTIVE))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("INVALID_PRICING_PERIOD"));
    }

    @Test
    void invalidRateReturnsValidationError() throws Exception {
        String token = login("phase4-admin@test.local");

        mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId, VehicleType.SEDAN, BigDecimal.ZERO, -1, 0,
                                FROM, UNTIL, PricingRuleStatus.ACTIVE))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }

    @Test
    void attendantCannotModifyPricingRules() throws Exception {
        String adminToken = login("phase4-admin@test.local");
        long ruleId = createRule(adminToken, VehicleType.SEDAN, FROM, UNTIL);
        String attendantToken = login("phase4-attendant@test.local");

        mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + attendantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId, VehicleType.SUV, BigDecimal.valueOf(100), 10, 60,
                                FROM, UNTIL, PricingRuleStatus.ACTIVE))))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch(ApiPaths.BASE + "/pricing-rules/" + ruleId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + attendantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new PricingRuleStatusRequest(PricingRuleStatus.INACTIVE))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + attendantToken))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
                        .string("X-Page-Size", "50"));
    }

    @Test
    void adminCanUpdateRuleAndChangeStatus() throws Exception {
        String token = login("phase4-admin@test.local");
        long ruleId = createRule(token, VehicleType.SEDAN, FROM, UNTIL);

        mockMvc.perform(put(ApiPaths.BASE + "/pricing-rules/" + ruleId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdatePricingRuleRequest(
                                lotId, VehicleType.SEDAN, BigDecimal.valueOf(150), 15, 30,
                                FROM, UNTIL, PricingRuleStatus.ACTIVE))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.hourlyRate").value(150))
                .andExpect(jsonPath("$.data.gracePeriodMinutes").value(15))
                .andExpect(jsonPath("$.data.billingIncrementMinutes").value(30));

        mockMvc.perform(patch(ApiPaths.BASE + "/pricing-rules/" + ruleId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new PricingRuleStatusRequest(PricingRuleStatus.INACTIVE))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("INACTIVE"));
    }

    @Test
    void pricingChangesDoNotModifySessionSnapshots() throws Exception {
        String token = login("phase4-admin@test.local");
        long ruleId = createRule(token, VehicleType.SEDAN, FROM, UNTIL);
        long vehicleId = registerVehicle(token);

        jdbcTemplate.update("""
                insert into parking_sessions
                    (vehicle_id, lot_id, attendant_id, pricing_rule_id, entry_time,
                     hourly_rate_snapshot, grace_period_snapshot, billing_increment_snapshot, status)
                values (?, ?, ?, ?, UTC_TIMESTAMP(), ?, ?, ?, 'ACTIVE')
                """,
                vehicleId,
                lotId,
                attendant.getUserId(),
                ruleId,
                BigDecimal.valueOf(100),
                10,
                60);

        mockMvc.perform(put(ApiPaths.BASE + "/pricing-rules/" + ruleId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdatePricingRuleRequest(
                                lotId, VehicleType.SEDAN, BigDecimal.valueOf(250), 20, 120,
                                FROM, UNTIL, PricingRuleStatus.ACTIVE))))
                .andExpect(status().isOk());

        var snapshot = jdbcTemplate.queryForMap(
                "select hourly_rate_snapshot, grace_period_snapshot, billing_increment_snapshot, pricing_rule_id "
                        + "from parking_sessions limit 1");
        assertThat((BigDecimal) snapshot.get("hourly_rate_snapshot"))
                .isEqualByComparingTo(BigDecimal.valueOf(100));
        assertThat(snapshot.get("grace_period_snapshot")).isEqualTo(10);
        assertThat(snapshot.get("billing_increment_snapshot")).isEqualTo(60);
        assertThat(((Number) snapshot.get("pricing_rule_id")).longValue()).isEqualTo(ruleId);
    }

    private User saveUser(String fullName, String email, UserRole role) {
        return userRepository.saveAndFlush(new User(
                fullName, email, null, passwordEncoder.encode("Phase4Pass123!"), role, UserStatus.ACTIVE));
    }

    private String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest(email, "Phase4Pass123!"))))
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("token").asText();
    }

    private long createLot(String token, int capacity) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/parking-lots")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateParkingLotRequest(
                                "Phase4 Lot", "Nairobi", capacity, ParkingLotStatus.ACTIVE))))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("lotId").asLong();
    }

    private long createRule(String token, VehicleType vehicleType, Instant from, Instant until) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/pricing-rules")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePricingRuleRequest(
                                lotId, vehicleType, BigDecimal.valueOf(100), 10, 60,
                                from, until, PricingRuleStatus.ACTIVE))))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("pricingRuleId").asLong();
    }

    private long registerVehicle(String token) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/vehicles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateVehicleRequest(
                                "KDA777G", VehicleType.SEDAN, "Toyota", "Vitz", owner.getUserId()))))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        return body.path("data").path("vehicleId").asLong();
    }
}
