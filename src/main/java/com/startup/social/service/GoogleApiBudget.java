package com.startup.social.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Google API çağrıları için günlük üst sınır (fatura sigortası). Sınıra gelinince {@link #tryAcquire}
 * false döner; çağıran yerel yedeğe düşer (kuş uçuşu mesafe, düz çizgi rota, ham koordinat).
 * Sayaçlar bellekte, İstanbul saatiyle gece yarısı sıfırlanır. Asıl koruma Google Cloud'daki
 * kota ve bütçe alarmı — bkz. docs/google-api-guvenlik.md.
 */
@Component
public class GoogleApiBudget {

    public enum Api { ROUTES, WALKING, ROADS, PLACES }

    private static final Logger LOGGER = LoggerFactory.getLogger(GoogleApiBudget.class);
    private static final ZoneId ISTANBUL = ZoneId.of("Europe/Istanbul");

    private final Map<Api, Integer> limits;
    private final Map<Api, AtomicInteger> counters = new ConcurrentHashMap<>();
    private volatile LocalDate day = LocalDate.now(ISTANBUL);

    public GoogleApiBudget(@Value("${app.google.daily-limit.routes:3000}") int routes,
                           @Value("${app.google.daily-limit.walking:3000}") int walking,
                           @Value("${app.google.daily-limit.roads:3000}") int roads,
                           @Value("${app.google.daily-limit.places:2000}") int places) {
        this.limits = Map.of(Api.ROUTES, routes, Api.WALKING, walking, Api.ROADS, roads, Api.PLACES, places);
    }

    /** Bir çağrı hakkı ister; günlük sınır dolduysa false (0 veya negatif sınır = sınırsız). */
    public boolean tryAcquire(Api api) {
        rollDayIfNeeded();
        int limit = limits.getOrDefault(api, 0);
        if (limit <= 0) {
            return true;
        }
        int used = counters.computeIfAbsent(api, key -> new AtomicInteger()).incrementAndGet();
        if (used == limit) {
            LOGGER.warn("Google {} daily limit reached ({}); falling back to local estimates until midnight", api, limit);
        }
        return used <= limit;
    }

    public int used(Api api) {
        rollDayIfNeeded();
        AtomicInteger counter = counters.get(api);
        return counter == null ? 0 : counter.get();
    }

    private void rollDayIfNeeded() {
        LocalDate today = LocalDate.now(ISTANBUL);
        if (!today.equals(day)) {
            synchronized (this) {
                if (!today.equals(day)) {
                    counters.clear();
                    day = today;
                }
            }
        }
    }
}
