package com.startup.social.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Tarayıcıda yakalanan JS hataları (frontend/src/lib/error-reporting.ts) backend loguna yazılır.
 * Üçüncü taraf hata servisi yok; kullanıcı verisi dışarı çıkmaz. Kimliksiz gelebilir (giriş ekranı hatası),
 * bu yüzden: alan uzunlukları kırpılır, satır sonları temizlenir (log enjeksiyonu), dakikada en fazla 60 kayıt.
 * Özellik: error-reporting.
 */
@RestController
@RequestMapping("/api/client-errors")
public class ClientErrorController {

    private static final Logger LOGGER = LoggerFactory.getLogger("client-error");
    private static final int PER_MINUTE_LIMIT = 60;

    private final AtomicInteger countThisMinute = new AtomicInteger();
    private volatile long minute = System.currentTimeMillis() / 60_000;

    @PostMapping
    public ResponseEntity<Void> report(@RequestBody(required = false) Map<String, Object> body) {
        long now = System.currentTimeMillis() / 60_000;
        if (now != minute) {
            minute = now;
            countThisMinute.set(0);
        }
        if (body != null && countThisMinute.incrementAndGet() <= PER_MINUTE_LIMIT) {
            LOGGER.warn("Client error: message={} | where={} | page={} | stack={}",
                    clean(body.get("message"), 300), clean(body.get("source"), 200),
                    clean(body.get("page"), 200), clean(body.get("stack"), 1500));
        }
        return ResponseEntity.noContent().build();
    }

    static String clean(Object value, int max) {
        if (value == null) {
            return "-";
        }
        String text = String.valueOf(value).replaceAll("[\\r\\n\\t]+", " ⏎ ");
        return text.length() > max ? text.substring(0, max) + "…" : text;
    }
}
