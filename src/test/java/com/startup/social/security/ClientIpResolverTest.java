package com.startup.social.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ClientIpResolverTest {

    private final ClientIpResolver resolver = new ClientIpResolver("127.0.0.1/32,172.16.0.0/12");

    @Test
    void ignoresForwardedHeaderFromUntrustedClient() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("192.168.1.50");
        request.addHeader("X-Forwarded-For", "1.2.3.4");
        assertEquals("192.168.1.50", resolver.resolve(request));
    }

    @Test
    void usesClosestHopWhenRequestComesFromTrustedProxy() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("172.19.0.4");
        request.addHeader("X-Forwarded-For", "6.6.6.6, 192.168.1.50");
        assertEquals("192.168.1.50", resolver.resolve(request));
    }

    @Test
    void cidrMatchingRespectsPrefix() {
        assertTrue(resolver.isTrusted("172.31.255.255"));
        assertFalse(resolver.isTrusted("172.32.0.1"));
        assertFalse(resolver.isTrusted("not-an-ip"));
    }
}
