package com.startup.social.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class LoginRateLimiterTest {

    @Test
    void blocksAfterMaxFailuresPerKey() {
        LoginRateLimiter limiter = new LoginRateLimiter(15, 1000);
        for (int i = 0; i < 10; i++) {
            assertFalse(limiter.isBlocked("pair:1.1.1.1|v@x.com", 10));
            limiter.recordFailure("pair:1.1.1.1|v@x.com");
        }
        assertTrue(limiter.isBlocked("pair:1.1.1.1|v@x.com", 10));
        // Kurban baska IP'den etkilenmez
        assertFalse(limiter.isBlocked("pair:2.2.2.2|v@x.com", 10));
    }

    @Test
    void trackedKeysAreCapped() {
        LoginRateLimiter limiter = new LoginRateLimiter(15, 1000);
        for (int i = 0; i < 5000; i++) {
            limiter.recordFailure("pair:1.1.1.1|rnd" + i + "@x.com");
        }
        assertTrue(limiter.trackedKeys() <= 1000, "bellek siniri asildi: " + limiter.trackedKeys());
    }

    @Test
    void resetClearsKey() {
        LoginRateLimiter limiter = new LoginRateLimiter(15, 1000);
        for (int i = 0; i < 3; i++) {
            limiter.recordFailure("ip:1.1.1.1");
        }
        assertTrue(limiter.isBlocked("ip:1.1.1.1", 3));
        limiter.reset("ip:1.1.1.1");
        assertFalse(limiter.isBlocked("ip:1.1.1.1", 3));
    }
}
