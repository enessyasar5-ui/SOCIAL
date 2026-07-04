package com.startup.social.security;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Basit, bagimliliksiz kaba-kuvvet korumasi. Login denemelerini istemci IP'sine gore
 * sayar; sabit bir zaman penceresinde cok fazla BASARISIZ deneme olursa o IP gecici
 * olarak bloklanir. Basarili giriste sayac sifirlanir, yani normal kullanici asla
 * kilitlenmez; yalnizca surekli yanlis sifre deneyen (bot) bloklanir.
 *
 * Not: Tek sunucu (in-memory) icin yeterli. Ileride birden fazla sunucuya
 * cikilirsa bu sayacin Redis gibi paylasimli bir depoya tasinmasi gerekir.
 */
@Component
public class LoginRateLimiter {

    private static final int MAX_FAILURES = 10;
    private static final long WINDOW_MS = 15 * 60 * 1000L; // 15 dakika

    private static final class Window {
        long windowStart;
        int count;

        Window(long start) {
            this.windowStart = start;
        }
    }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public boolean isBlocked(String key) {
        Window w = windows.get(key);
        if (w == null) {
            return false;
        }
        synchronized (w) {
            if (System.currentTimeMillis() - w.windowStart > WINDOW_MS) {
                return false; // pencere doldu, blok kalkti
            }
            return w.count >= MAX_FAILURES;
        }
    }

    public void recordFailure(String key) {
        long now = System.currentTimeMillis();
        Window w = windows.computeIfAbsent(key, k -> new Window(now));
        synchronized (w) {
            if (now - w.windowStart > WINDOW_MS) {
                w.windowStart = now;
                w.count = 0;
            }
            w.count++;
        }
    }

    public void reset(String key) {
        windows.remove(key);
    }
}
