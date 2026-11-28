package com.parking.config;

import com.parking.auth.security.JwtAuthenticationFilter;
import com.parking.common.constants.ApiPaths;
import com.parking.common.exception.RestAccessDeniedHandler;
import com.parking.common.exception.RestAuthenticationEntryPoint;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            RestAuthenticationEntryPoint authenticationEntryPoint,
            RestAccessDeniedHandler accessDeniedHandler,
            JwtAuthenticationFilter jwtAuthenticationFilter) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(
                                ApiPaths.BASE + "/auth/login",
                                "/swagger-ui.html",
                                "/swagger-ui/**",
                                "/v3/api-docs/**",
                                "/error").permitAll()
                        .requestMatchers(ApiPaths.BASE + "/users/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, ApiPaths.BASE + "/vehicles/**")
                        .hasAnyRole("ADMIN", "ATTENDANT", "OWNER")
                        .requestMatchers(ApiPaths.BASE + "/vehicles/**")
                        .hasAnyRole("ADMIN", "ATTENDANT")
                        .requestMatchers(HttpMethod.GET, ApiPaths.BASE + "/parking-lots/**")
                        .hasAnyRole("ADMIN", "ATTENDANT")
                        .requestMatchers(ApiPaths.BASE + "/parking-lots/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, ApiPaths.BASE + "/pricing-rules/**")
                        .hasAnyRole("ADMIN", "ATTENDANT")
                        .requestMatchers(ApiPaths.BASE + "/pricing-rules/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, ApiPaths.BASE + "/sessions/**")
                        .hasAnyRole("ADMIN", "ATTENDANT", "OWNER")
                        .requestMatchers(ApiPaths.BASE + "/sessions/**")
                        .hasAnyRole("ADMIN", "ATTENDANT")
                        .requestMatchers(ApiPaths.BASE + "/tickets/**")
                        .hasAnyRole("ADMIN", "ATTENDANT")
                        .requestMatchers(HttpMethod.POST, ApiPaths.BASE + "/payments/callback")
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, ApiPaths.BASE + "/payments/**")
                        .hasAnyRole("ADMIN", "ATTENDANT", "OWNER")
                        .requestMatchers(ApiPaths.BASE + "/payments/mpesa")
                        .hasAnyRole("ADMIN", "ATTENDANT", "OWNER")
                        .requestMatchers(ApiPaths.BASE + "/payments/wallet").hasRole("OWNER")
                        .requestMatchers(ApiPaths.BASE + "/payments/**")
                        .hasAnyRole("ADMIN", "ATTENDANT")
                        .requestMatchers(ApiPaths.BASE + "/wallet/**").hasRole("OWNER")
                        .requestMatchers(ApiPaths.BASE + "/dashboard/**")
                        .hasAnyRole("ADMIN", "ATTENDANT")
                        .requestMatchers(ApiPaths.BASE + "/reports/**")
                        .hasAnyRole("ADMIN", "ATTENDANT")
                        .requestMatchers(ApiPaths.BASE + "/**").authenticated()
                        .anyRequest().denyAll())
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))
                .addFilterBefore(jwtAuthenticationFilter, AnonymousAuthenticationFilter.class);

        return http.build();
    }
}
