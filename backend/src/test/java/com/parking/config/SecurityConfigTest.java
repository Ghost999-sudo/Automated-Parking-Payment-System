package com.parking.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityConfigTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void protectedEndpointReturnsJson401WhenUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/v1/users"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("UNAUTHORIZED"));
    }

    @Test
    void authenticatedRequestIsNotRejectedBySecurity() throws Exception {
        mockMvc.perform(get("/api/v1/no-such-endpoint").with(user("tester").roles("ADMIN")))
                .andExpect(status().isNotFound());
    }

    @Test
    void openApiDocumentationIsPublic() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk());
    }

    @Test
    void openApiDocumentsBearerSecurityOnlyOnProtectedOperations() throws Exception {
        String body = mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode document = objectMapper.readTree(body);

        JsonNode login = document.path("paths").path("/api/v1/auth/login").path("post");
        JsonNode callback = document.path("paths").path("/api/v1/payments/callback").path("post");
        JsonNode users = document.path("paths").path("/api/v1/users").path("get");

        assertThat(login.path("security").isMissingNode()
                || login.path("security").isEmpty()).isTrue();
        assertThat(callback.path("security").isMissingNode()
                || callback.path("security").isEmpty()).isTrue();
        assertThat(users.path("security").toString()).contains("bearerAuth");
        assertThat(users.path("responses").has("401")).isTrue();
        assertThat(users.path("responses").has("422")).isTrue();

        JsonNode ticketPost = document.path("paths").path("/api/v1/tickets/validate").path("post");
        JsonNode legacyTicketGet = document.path("paths")
                .path("/api/v1/tickets/validate/{token}").path("get");
        assertThat(ticketPost.path("security").toString()).contains("bearerAuth");
        assertThat(legacyTicketGet.path("deprecated").asBoolean()).isTrue();
    }

    @Test
    void preflightRequestFromReactOriginIsAllowed() throws Exception {
        mockMvc.perform(options("/api/v1/users")
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization, Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173"));
    }

    @Test
    void passwordEncoderUsesBcrypt() {
        String hash = passwordEncoder.encode("test-password");

        assertThat(hash).startsWith("$2");
        assertThat(passwordEncoder.matches("test-password", hash)).isTrue();
    }
}
