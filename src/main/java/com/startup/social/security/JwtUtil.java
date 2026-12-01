package com.startup.social.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;

@Component
public class JwtUtil {

    /** application.properties'teki bilinen gelistirme varsayilani. Prod'da ASLA kullanilmamali. */
    private static final String INSECURE_DEFAULT_SECRET = "change-me-please-change-me-please-1234567890";

    private final String secret;
    private final long expirationMillis;

    public JwtUtil(@Value("${app.jwt.secret}") String secret,
                   @Value("${app.jwt.expiration-hours:24}") long expirationHours,
                   @Value("${spring.profiles.active:}") String activeProfiles) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException(
                    "APP_JWT_SECRET ayarlanmamis. Uretmek icin: python scripts/generate-jwt-secret.py (ciktisini .env'ye ekle).");
        }
        if (secret.length() < 32) {
            throw new IllegalArgumentException("app.jwt.secret must be at least 32 characters long");
        }
        // Herkesin bildigi eski varsayilan anahtarla HICBIR ortamda acilma: bu anahtarla biri sahte token
        // uretip istedigi hesaba (admin dahil) girebilir. Eskiden yalnizca "prod" profilinde reddediliyordu,
        // ama Docker kurulumu bu profili acmadigi icin koruma fiilen calismiyordu.
        if (INSECURE_DEFAULT_SECRET.equals(secret)) {
            throw new IllegalStateException(
                    "Guvenli olmayan varsayilan JWT anahtari kullanilamaz. APP_JWT_SECRET'i guclu, rastgele bir degerle ayarlayin "
                            + "(python scripts/generate-jwt-secret.py).");
        }
        this.secret = secret;
        this.expirationMillis = expirationHours * 60L * 60L * 1000L;
    }

    private SecretKey getKey() {
        return Keys.hmacShaKeyFor(secret.getBytes());
    }

    public String generateToken(String email) {
        return Jwts.builder()
                .subject(email)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expirationMillis))
                .signWith(getKey())
                .compact();
    }

    public String extractEmail(String token) {
        return Jwts.parser()
                .verifyWith(getKey())
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();
    }

    public boolean isTokenValid(String token) {
        try {
            extractEmail(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
