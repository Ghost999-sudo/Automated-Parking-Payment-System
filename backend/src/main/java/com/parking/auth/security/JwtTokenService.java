package com.parking.auth.security;

import com.parking.auth.service.AuthenticatedUser;
import com.parking.config.JwtProperties;
import com.parking.user.entity.User;
import com.parking.user.entity.UserRole;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

@Service
public class JwtTokenService {

    private final JwtProperties properties;
    private final SecretKey signingKey;
    private final Clock clock;

    public JwtTokenService(JwtProperties properties, Clock clock) {
        this.properties = properties;
        this.signingKey = Keys.hmacShaKeyFor(properties.secret().getBytes(StandardCharsets.UTF_8));
        this.clock = clock;
    }

    public String generateToken(User user) {
        var issuedAt = clock.instant();
        var expiresAt = issuedAt.plus(properties.accessTokenExpiry());

        return Jwts.builder()
                .issuer(properties.issuer())
                .subject(user.getEmail())
                .id(UUID.randomUUID().toString())
                .claim("userId", user.getUserId())
                .claim("role", user.getRole().name())
                .issuedAt(Date.from(issuedAt))
                .expiration(Date.from(expiresAt))
                .signWith(signingKey)
                .compact();
    }

    public AuthenticatedUser parse(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        if (!properties.issuer().equals(claims.getIssuer())) {
            throw new JwtException("Unexpected token issuer");
        }

        Object userIdClaim = claims.get("userId");
        Object roleClaim = claims.get("role");
        if (!(userIdClaim instanceof Number userIdNumber) || !(roleClaim instanceof String roleName)) {
            throw new JwtException("Token is missing required claims");
        }

        return new AuthenticatedUser(
                userIdNumber.longValue(),
                claims.getSubject(),
                UserRole.valueOf(roleName));
    }

    public long accessTokenExpirySeconds() {
        return properties.accessTokenExpiry().getSeconds();
    }
}
