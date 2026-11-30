package com.startup.social.service;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalInt;

/**
 * Yolcunun bulunduğu yerden biniş noktasına GERÇEK yürüme mesafesi (Google Routes, travelMode=WALK).
 *
 * Neden: kuş uçuşu mesafe yanıltıcı. Otoyolun ya da derenin karşısındaki durak kuş uçuşu 120 m görünür,
 * yürüyerek 1.5 km olabilir. Sonuçlar ~1 m hassasiyetle önbelleğe alınır (aynı nokta tekrar sorulmaz).
 * Anahtar yoksa ya da Google yanıt vermezse boş döner → çağıran kuş uçuşu mesafeyle devam eder.
 */
@Service
public class WalkingDistanceService {

    private static final Logger LOGGER = LoggerFactory.getLogger(WalkingDistanceService.class);
    private static final int CACHE_LIMIT = 5_000;

    private final RestClient restClient;
    private final String apiKey;

    private GoogleApiBudget budget;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    void setBudget(GoogleApiBudget budget) {
        this.budget = budget;
    }

    private boolean withinBudget(GoogleApiBudget.Api api) {
        return budget == null || budget.tryAcquire(api);
    }
    private final Map<String, Integer> cache = new LinkedHashMap<>(256, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Integer> eldest) {
            return size() > CACHE_LIMIT;
        }
    };

    public WalkingDistanceService(RestClient.Builder restClientBuilder,
                                  @Value("${app.google.routes.base-url:https://routes.googleapis.com}") String baseUrl,
                                  @Value("${app.google.routes.api-key:}") String apiKey) {
        this.restClient = restClientBuilder.baseUrl(baseUrl).build();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
    }

    public OptionalInt walkingMeters(double fromLatitude, double fromLongitude, double toLatitude, double toLongitude) {
        if (apiKey.isBlank()) {
            return OptionalInt.empty();
        }
        String key = String.format(java.util.Locale.ROOT, "%.5f,%.5f>%.5f,%.5f", fromLatitude, fromLongitude, toLatitude, toLongitude);
        synchronized (cache) {
            Integer cached = cache.get(key);
            if (cached != null) {
                return OptionalInt.of(cached);
            }
        }
        if (!withinBudget(GoogleApiBudget.Api.WALKING)) {
            return OptionalInt.empty();
        }
        try {
            JsonNode response = restClient.post()
                    .uri("/directions/v2:computeRoutes")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Goog-Api-Key", apiKey)
                    .header("X-Goog-FieldMask", "routes.distanceMeters")
                    .body(Map.of(
                            "origin", waypoint(fromLatitude, fromLongitude),
                            "destination", waypoint(toLatitude, toLongitude),
                            "travelMode", "WALK"))
                    .retrieve()
                    .body(JsonNode.class);
            Optional<Integer> meters = Optional.ofNullable(response)
                    .map(body -> body.path("routes").path(0).path("distanceMeters"))
                    .filter(JsonNode::isNumber)
                    .map(JsonNode::asInt);
            if (meters.isEmpty()) {
                return OptionalInt.empty();
            }
            synchronized (cache) {
                cache.put(key, meters.get());
            }
            return OptionalInt.of(meters.get());
        } catch (RestClientException exception) {
            LOGGER.warn("Google walking distance request failed, using straight-line distance: {}", exception.getMessage());
            return OptionalInt.empty();
        }
    }

    private static Map<String, Object> waypoint(double latitude, double longitude) {
        return Map.of("location", Map.of("latLng", Map.of("latitude", latitude, "longitude", longitude)));
    }
}
