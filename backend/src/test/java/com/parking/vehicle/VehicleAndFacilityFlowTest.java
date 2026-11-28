package com.parking.vehicle;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.parking.audit.repository.AuditLogRepository;
import com.parking.auth.dto.LoginRequest;
import com.parking.common.constants.ApiPaths;
import com.parking.parkinglot.dto.CreateParkingLotRequest;
import com.parking.parkinglot.dto.UpdateParkingLotRequest;
import com.parking.parkinglot.entity.ParkingLotStatus;
import com.parking.parkinglot.repository.ParkingLotRepository;
import com.parking.pricing.repository.PricingRuleRepository;
import com.parking.user.entity.User;
import com.parking.user.entity.UserRole;
import com.parking.user.entity.UserStatus;
import com.parking.user.repository.UserRepository;
import com.parking.vehicle.dto.CreateVehicleRequest;
import com.parking.vehicle.entity.VehicleType;
import com.parking.vehicle.repository.VehicleRepository;
import java.math.BigDecimal;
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
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class VehicleAndFacilityFlowTest {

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
    private User otherOwner;

    @BeforeEach
    void setUp() {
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

        admin = saveUser("Phase3 Admin", "phase3-admin@test.local", UserRole.ADMIN);
        attendant = saveUser("Phase3 Attendant", "phase3-attendant@test.local", UserRole.ATTENDANT);
        owner = saveUser("Phase3 Owner", "phase3-owner@test.local", UserRole.OWNER);
        otherOwner = saveUser("Phase3 Other Owner", "phase3-other-owner@test.local", UserRole.OWNER);
    }

    @Test
    void adminRegistersVehicleWithNormalizedPlate() throws Exception {
        String token = login("phase3-admin@test.local");

        mockMvc.perform(post(ApiPaths.BASE + "/vehicles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateVehicleRequest(
                                " kda 123 a ", VehicleType.SEDAN, "Toyota", "Vitz", owner.getUserId()))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.plateNumber").value("KDA123A"))
                .andExpect(jsonPath("$.data.vehicleType").value("SEDAN"))
                .andExpect(jsonPath("$.data.ownerId").value(owner.getUserId()))
                .andExpect(jsonPath("$.data.createdAt").isNotEmpty());

        assertThat(vehicleRepository.findByPlateNumber("KDA123A")).isPresent();
        assertThat(auditLogRepository.count()).isPositive();
    }

    @Test
    void duplicatePlateNumberReturnsConflict() throws Exception {
        String token = login("phase3-admin@test.local");
        registerVehicle(token, "KDA123A", owner.getUserId());

        mockMvc.perform(post(ApiPaths.BASE + "/vehicles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateVehicleRequest(
                                "kda123a", VehicleType.SUV, "Nissan", "X-Trail", null))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("VEHICLE_ALREADY_EXISTS"));
    }

    @Test
    void ownerOnlySeesAssociatedVehicles() throws Exception {
        String adminToken = login("phase3-admin@test.local");
        registerVehicle(adminToken, "KDA111A", owner.getUserId());
        registerVehicle(adminToken, "KDA222B", otherOwner.getUserId());
        String ownerToken = login("phase3-owner@test.local");

        mockMvc.perform(get(ApiPaths.BASE + "/vehicles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Total-Count", "1"))
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].plateNumber").value("KDA111A"));

        Long otherVehicleId = vehicleRepository.findByPlateNumber("KDA222B").orElseThrow().getVehicleId();
        mockMvc.perform(get(ApiPaths.BASE + "/vehicles/" + otherVehicleId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("VEHICLE_NOT_FOUND"));
    }

    @Test
    void attendantCanRegisterVehicleButCannotCreateFacility() throws Exception {
        String token = login("phase3-attendant@test.local");

        mockMvc.perform(post(ApiPaths.BASE + "/vehicles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateVehicleRequest(
                                "KDA333C", VehicleType.MOTORCYCLE, "Bajaj", "Boxer", null))))
                .andExpect(status().isCreated());

        mockMvc.perform(post(ApiPaths.BASE + "/parking-lots")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateParkingLotRequest(
                                "Attendant Lot", "Nairobi", 10, ParkingLotStatus.ACTIVE))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode").value("FORBIDDEN"));
    }

    @Test
    void ownerMustBeAnActiveOwnerAccount() throws Exception {
        String token = login("phase3-admin@test.local");

        mockMvc.perform(post(ApiPaths.BASE + "/vehicles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateVehicleRequest(
                                "KDA444D", VehicleType.SEDAN, null, null, admin.getUserId()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("INVALID_OWNER"));
    }

    @Test
    void adminCanCreateAndUpdateFacility() throws Exception {
        String token = login("phase3-admin@test.local");

        MvcResult created = mockMvc.perform(post(ApiPaths.BASE + "/parking-lots")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateParkingLotRequest(
                                "Main Lot", "Nairobi CBD", 20, ParkingLotStatus.ACTIVE))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                .andReturn();

        long lotId = objectMapper.readTree(created.getResponse().getContentAsString())
                .path("data").path("lotId").asLong();

        mockMvc.perform(put(ApiPaths.BASE + "/parking-lots/" + lotId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateParkingLotRequest(
                                "Main Lot", "Nairobi CBD", 30, ParkingLotStatus.INACTIVE))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalCapacity").value(30))
                .andExpect(jsonPath("$.data.status").value("INACTIVE"));
    }

    @Test
    void occupancyCountsOnlyActiveSessions() throws Exception {
        String token = login("phase3-admin@test.local");
        long lotId = createLot(token, 2);
        long vehicleId = registerVehicle(token, "KDA555E", owner.getUserId());

        insertSession(vehicleId, lotId, "ACTIVE");
        insertSession(vehicleId, lotId, "COMPLETED");

        mockMvc.perform(get(ApiPaths.BASE + "/parking-lots/" + lotId + "/occupancy")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalCapacity").value(2))
                .andExpect(jsonPath("$.data.occupiedSpaces").value(1))
                .andExpect(jsonPath("$.data.availableSpaces").value(1));
    }

    private User saveUser(String fullName, String email, UserRole role) {
        return userRepository.saveAndFlush(new User(
                fullName,
                email,
                null,
                passwordEncoder.encode("Phase3Pass123!"),
                role,
                UserStatus.ACTIVE));
    }

    private String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest(email, "Phase3Pass123!"))))
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data")
                .path("token")
                .asText();
    }

    private long registerVehicle(String token, String plateNumber, Long ownerId) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/vehicles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateVehicleRequest(
                                plateNumber, VehicleType.SEDAN, "Toyota", "Vitz", ownerId))))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data")
                .path("vehicleId")
                .asLong();
    }

    private long createLot(String token, int capacity) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/parking-lots")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateParkingLotRequest(
                                "Occupancy Lot", "Nairobi", capacity, ParkingLotStatus.ACTIVE))))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data")
                .path("lotId")
                .asLong();
    }

    private void insertSession(long vehicleId, long lotId, String status) {
        jdbcTemplate.update("""
                insert into parking_sessions
                    (vehicle_id, lot_id, attendant_id, entry_time,
                     hourly_rate_snapshot, grace_period_snapshot,
                     billing_increment_snapshot, status)
                values (?, ?, ?, UTC_TIMESTAMP(), ?, ?, ?, ?)
                """,
                vehicleId,
                lotId,
                attendant.getUserId(),
                BigDecimal.valueOf(100),
                0,
                60,
                status);
    }
}
