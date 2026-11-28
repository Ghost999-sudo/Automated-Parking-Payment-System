package com.parking.config;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties({CorsProperties.class, JwtProperties.class})
public class ApplicationConfig {

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }

    @Bean("displayTimeZone")
    ZoneId displayTimeZone(@Value("${parking.display-time-zone:Africa/Nairobi}") String zoneId) {
        return ZoneId.of(zoneId);
    }
}
