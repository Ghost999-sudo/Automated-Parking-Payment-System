package com.parking.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import java.util.List;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI parkingApi() {
        SecurityScheme bearerAuth = new SecurityScheme()
                .name("bearerAuth")
                .type(SecurityScheme.Type.HTTP)
                .scheme("bearer")
                .bearerFormat("JWT");

        return new OpenAPI()
                .info(new Info()
                        .title("Automated Parking Management API")
                        .version("v1")
                        .description("REST API for the automated parking management and payment system."))
                .servers(List.of(new Server().url("http://localhost:8080")))
                .components(new Components().addSecuritySchemes("bearerAuth", bearerAuth));
    }

    /** Documents the standard error envelope once for every operation. */
    @Bean
    OpenApiCustomizer standardErrorResponses() {
        return openApi -> openApi.getPaths().values().forEach(pathItem ->
                pathItem.readOperations().forEach(operation -> {
                    if (operation.getResponses() == null) {
                        operation.setResponses(new io.swagger.v3.oas.models.responses.ApiResponses());
                    }
                    operation.getResponses().putIfAbsent("400",
                            new ApiResponse().description("Malformed request or invalid parameter"));
                    operation.getResponses().putIfAbsent("401",
                            new ApiResponse().description("Missing, invalid or revoked credentials"));
                    operation.getResponses().putIfAbsent("403",
                            new ApiResponse().description("Authenticated user lacks the required role"));
                    operation.getResponses().putIfAbsent("422",
                            new ApiResponse().description("Request validation failed"));
                    operation.getResponses().putIfAbsent("500",
                            new ApiResponse().description("Unexpected server error"));
                }));
    }
}
