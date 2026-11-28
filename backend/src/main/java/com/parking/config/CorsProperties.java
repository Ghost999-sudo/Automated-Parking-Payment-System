package com.parking.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "parking.cors")
public record CorsProperties(
        @DefaultValue("http://localhost:5173") List<String> allowedOrigins,
        @DefaultValue({"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}) List<String> allowedMethods,
        @DefaultValue({"Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"}) List<String> allowedHeaders,
        @DefaultValue("false") boolean allowCredentials) {
}
