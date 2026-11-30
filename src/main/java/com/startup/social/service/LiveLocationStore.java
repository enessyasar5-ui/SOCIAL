package com.startup.social.service;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Aktif sürüşlerin SON konumu, yalnızca bellekte (veritabanına yazılmaz, sunucu yeniden başlayınca silinir).
 * Kullanan: paylaşım linki (sürüş izleme), "sürücü yaklaşıyor" bildirimi, rota sapma uyarısı.
 * 15 dakikadan eski konum "bilinmiyor" sayılır.
 */
@Component
public class LiveLocationStore {

    public record LiveLocation(double latitude, double longitude, Instant at) {
    }

    private static final long STALE_SECONDS = 15 * 60;

    private final Map<Long, LiveLocation> byTrip = new ConcurrentHashMap<>();

    public void update(Long tripId, double latitude, double longitude) {
        if (tripId != null) {
            byTrip.put(tripId, new LiveLocation(latitude, longitude, Instant.now()));
        }
    }

    public Optional<LiveLocation> latest(Long tripId) {
        if (tripId == null) {
            return Optional.empty();
        }
        LiveLocation location = byTrip.get(tripId);
        if (location == null || location.at().isBefore(Instant.now().minusSeconds(STALE_SECONDS))) {
            return Optional.empty();
        }
        return Optional.of(location);
    }

    public void clear(Long tripId) {
        if (tripId != null) {
            byTrip.remove(tripId);
        }
    }
}
