package com.parking.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.parking.audit.repository.AuditLogRepository;
import com.parking.auth.dto.LoginRequest;
import com.parking.common.constants.ApiPaths;
import com.parking.user.dto.CreateUserRequest;
import com.parking.user.dto.UpdateUserRequest;
import com.parking.user.entity.User;
import com.parking.user.entity.UserRole;
import com.parking.user.entity.UserStatus;
import com.parking.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.jdbc.core.JdbcTemplate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AuthAndUserFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private User admin;
    private User owner;

    @BeforeEach
    void setUp() {
        // Clean every dependent table in FK-safe order so the suite is independent of class order.
        jdbcTemplate.update("delete from payment_callbacks");
        jdbcTemplate.update("delete from wallet_deposit_requests");
        jdbcTemplate.update("delete from wallet_transactions");
        jdbcTemplate.update("delete from payments");
        jdbcTemplate.update("delete from ticket_events");
        jdbcTemplate.update("delete from parking_sessions");
        jdbcTemplate.update("delete from pricing_rules");
        jdbcTemplate.update("delete from vehicles");
        jdbcTemplate.update("delete from parking_lots");
        jdbcTemplate.update("delete from wallets");
        auditLogRepository.deleteAll();
        userRepository.deleteAll();

        admin = userRepository.saveAndFlush(new User(
                "Test Admin",
                "admin@test.local",
                null,
                passwordEncoder.encode("AdminPass123!"),
                UserRole.ADMIN,
                UserStatus.ACTIVE));

        owner = userRepository.saveAndFlush(new User(
                "Test Owner",
                "owner@test.local",
                "0712345678",
                passwordEncoder.encode("OwnerPass123!"),
                UserRole.OWNER,
                UserStatus.ACTIVE));
    }

    @Test
    void loginReturnsBearerToken() throws Exception {
        mockMvc.perform(post(ApiPaths.BASE + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest("admin@test.local", "AdminPass123!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.user.email").value("admin@test.local"))
                .andExpect(jsonPath("$.data.user.passwordHash").doesNotExist());
    }

    @Test
    void invalidPasswordReturnsUnauthorized() throws Exception {
        mockMvc.perform(post(ApiPaths.BASE + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest("admin@test.local", "WrongPass123!"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("INVALID_CREDENTIALS"));

        assertThat(auditLogRepository.count()).isPositive();
    }

    @Test
    void inactiveUserCannotLogIn() throws Exception {
        owner.setStatus(UserStatus.INACTIVE);
        userRepository.saveAndFlush(owner);

        mockMvc.perform(post(ApiPaths.BASE + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest("owner@test.local", "OwnerPass123!"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("USER_INACTIVE"));
    }

    @Test
    void authenticatedUserCanBeRetrieved() throws Exception {
        String token = login("owner@test.local", "OwnerPass123!");

        mockMvc.perform(get(ApiPaths.BASE + "/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.userId").value(owner.getUserId()))
                .andExpect(jsonPath("$.data.role").value("OWNER"));
    }

    @Test
    void tamperedTokenIsRejected() throws Exception {
        String token = login("owner@test.local", "OwnerPass123!");

        mockMvc.perform(get(ApiPaths.BASE + "/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token + "x"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("UNAUTHORIZED"));
    }

    @Test
    void ownerCannotListUsers() throws Exception {
        String token = login("owner@test.local", "OwnerPass123!");

        mockMvc.perform(get(ApiPaths.BASE + "/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode").value("FORBIDDEN"));
    }

    @Test
    void adminCanCreateUserWithHashedPassword() throws Exception {
        String token = login("admin@test.local", "AdminPass123!");
        CreateUserRequest request = new CreateUserRequest(
                "New Owner", "new.owner@test.local", "0711111111", "NewOwnerPass123!", UserRole.OWNER);

        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value("new.owner@test.local"))
                .andExpect(jsonPath("$.data.role").value("OWNER"))
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        Long newUserId = body.path("data").path("userId").asLong();
        User created = userRepository.findById(newUserId).orElseThrow();

        assertThat(created.getPasswordHash()).startsWith("$2");
        assertThat(created.getPasswordHash()).doesNotContain("NewOwnerPass123!");
        assertThat(created.getStatus()).isEqualTo(UserStatus.ACTIVE);
        assertThat(auditLogRepository.count()).isGreaterThan(0);
    }

    @Test
    void adminCanListGetAndUpdateUser() throws Exception {
        String token = login("admin@test.local", "AdminPass123!");

        mockMvc.perform(get(ApiPaths.BASE + "/users")
                        .param("page", "0")
                        .param("size", "1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Total-Count", "2"))
                .andExpect(header().string("X-Page", "0"))
                .andExpect(header().string("X-Page-Size", "1"))
                .andExpect(jsonPath("$.data.length()").value(1));

        mockMvc.perform(get(ApiPaths.BASE + "/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2));

        mockMvc.perform(get(ApiPaths.BASE + "/users")
                        .param("size", "0")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));

        mockMvc.perform(get(ApiPaths.BASE + "/users/" + owner.getUserId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("owner@test.local"));

        UpdateUserRequest request = new UpdateUserRequest(
                "Updated Owner", "owner@test.local", "0799999999", UserRole.ATTENDANT);

        mockMvc.perform(put(ApiPaths.BASE + "/users/" + owner.getUserId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fullName").value("Updated Owner"))
                .andExpect(jsonPath("$.data.role").value("ATTENDANT"));
    }

    @Test
    void duplicateEmailReturnsConflict() throws Exception {
        String token = login("admin@test.local", "AdminPass123!");
        CreateUserRequest request = new CreateUserRequest(
                "Duplicate", "OWNER@TEST.LOCAL", null, "DuplicatePass123!", UserRole.OWNER);

        mockMvc.perform(post(ApiPaths.BASE + "/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("EMAIL_ALREADY_EXISTS"));
    }

    @Test
    void deactivationImmediatelyRevokesExistingToken() throws Exception {
        String ownerToken = login("owner@test.local", "OwnerPass123!");
        String adminToken = login("admin@test.local", "AdminPass123!");

        mockMvc.perform(patch(ApiPaths.BASE + "/users/" + owner.getUserId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"INACTIVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("INACTIVE"));

        mockMvc.perform(get(ApiPaths.BASE + "/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("UNAUTHORIZED"));
    }

    @Test
    void logoutReturnsSuccess() throws Exception {
        String token = login("owner@test.local", "OwnerPass123!");

        mockMvc.perform(post(ApiPaths.BASE + "/auth/logout")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Logged out successfully"));
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post(ApiPaths.BASE + "/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data")
                .path("token")
                .asText();
    }
}
