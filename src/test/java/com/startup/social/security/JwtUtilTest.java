package com.startup.social.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtUtilTest {

    private static final String STRONG = "test-only-secret-0123456789-abcdefghijklmnopqrstuvwxyz-XYZ";

    @Test
    void refusesTheWellKnownDefaultSecretInEveryProfile() {
        assertThrows(IllegalStateException.class,
                () -> new JwtUtil("change-me-please-change-me-please-1234567890", 24, ""));
        assertThrows(IllegalStateException.class,
                () -> new JwtUtil("change-me-please-change-me-please-1234567890", 24, "prod"));
    }

    @Test
    void refusesMissingOrShortSecret() {
        assertThrows(IllegalStateException.class, () -> new JwtUtil("", 24, ""));
        assertThrows(IllegalStateException.class, () -> new JwtUtil(null, 24, ""));
        assertThrows(IllegalArgumentException.class, () -> new JwtUtil("too-short", 24, ""));
    }

    @Test
    void issuedTokenVerifiesAndCarriesTheEmail() {
        JwtUtil jwt = new JwtUtil(STRONG, 24, "");
        String token = jwt.generateToken("demo@example.com");
        assertTrue(jwt.isTokenValid(token));
        assertEquals("demo@example.com", jwt.extractEmail(token));
    }

    @Test
    void rejectsTamperedTokensAndTokensSignedWithAnotherKey() {
        JwtUtil jwt = new JwtUtil(STRONG, 24, "");
        String token = jwt.generateToken("demo@example.com");
        String tampered = token.substring(0, token.length() - 3) + (token.endsWith("A") ? "BBB" : "AAA");
        assertFalse(jwt.isTokenValid(tampered));

        JwtUtil attacker = new JwtUtil("another-secret-0123456789-abcdefghijklmnopqrstuvwxyz-QQQ", 24, "");
        assertFalse(jwt.isTokenValid(attacker.generateToken("admin@example.com")));
    }

    @Test
    void expiredTokenIsRejected() {
        JwtUtil expired = new JwtUtil(STRONG, -1, "");
        assertFalse(expired.isTokenValid(expired.generateToken("demo@example.com")));
    }
}
