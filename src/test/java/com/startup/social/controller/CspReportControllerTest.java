package com.startup.social.controller;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class CspReportControllerTest {

    @Test
    void urlsLoseQueryAndFragment() {
        assertEquals("https://evil.example/x.js", CspReportController.cleanUrl("https://evil.example/x.js?token=abc#f"));
    }

    @Test
    void controlCharactersCannotForgeLogLines() {
        String v = CspReportController.clean("script-src\nCSP ihlali: sahte satir\r", 100);
        assertFalse(v.contains("\n"));
        assertFalse(v.contains("\r"));
    }

    @Test
    void longValuesAreTruncated() {
        assertTrue(CspReportController.cleanUrl("https://a.example/" + "x".repeat(1000)).length() <= 201);
    }
}
