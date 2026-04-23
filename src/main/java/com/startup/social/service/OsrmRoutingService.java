package com.startup.social.service;

import com.startup.social.dto.RoutePathPointDTO;
import com.startup.social.entity.VirtualStop;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Locale;
import java.util.stream.IntStream;

@Service
public class OsrmRoutingService implements RoutingService {

    private static final Logger logger = LoggerFactory.getLogger(OsrmRoutingService.class);
    private static final int FALLBACK_POINT_COUNT = 12;
    private static final int MAX_ALTERNATIVES = 3;
    private static final String PRIMARY_PROVIDER = "OSRM";
    private static final String FALLBACK_PROVIDER = "FALLBACK_STRAIGHT_LINE";

    private final RestClient restClient;
    private final String routingProfile;

    public OsrmRoutingService(RestClient.Builder restClientBuilder,
                              @Value("${app.routing.osrm-base-url:https://router.project-osrm.org}") String osrmBaseUrl,
                              @Value("${app.routing.profile:driving}") String routingProfile) {
        this.restClient = restClientBuilder
                .baseUrl(osrmBaseUrl)
                .build();
        this.routingProfile = routingProfile;
    }

    @Override
    public RoutingResult buildRoute(VirtualStop originStop, VirtualStop destinationStop) {
        try {
            String coordinates = String.format(
                    Locale.US,
                    "%f,%f;%f,%f",
                    originStop.getLongitude(),
                    originStop.getLatitude(),
                    destinationStop.getLongitude(),
                    destinationStop.getLatitude()
            );

            OsrmRouteResponse response = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/route/v1/{profile}/{coordinates}")
                            .queryParam("alternatives", "true")
                            .queryParam("overview", "full")
                            .queryParam("geometries", "geojson")
                            .queryParam("steps", "false")
                            .queryParam("continue_straight", "true")
                            .build(routingProfile, coordinates))
                    .retrieve()
                    .body(OsrmRouteResponse.class);

            if (response == null || response.routes() == null || response.routes().isEmpty()) {
                throw new IllegalStateException("OSRM did not return a route");
            }

            List<RoutingAlternativeResult> alternatives = response.routes().stream()
                    .limit(MAX_ALTERNATIVES)
                    .map(this::toAlternative)
                    .toList();

            if (alternatives.isEmpty()) {
                throw new IllegalStateException("OSRM route geometry is not usable");
            }

            return new RoutingResult(alternatives, PRIMARY_PROVIDER);
        } catch (Exception exception) {
            logger.warn(
                    "Falling back to straight line routing between '{}' and '{}': {}",
                    originStop.getName(),
                    destinationStop.getName(),
                    exception.getMessage()
            );
            return buildFallbackRoute(originStop, destinationStop);
        }
    }

    private RoutingResult buildFallbackRoute(VirtualStop originStop, VirtualStop destinationStop) {
        List<RoutePathPointDTO> routePath = IntStream.rangeClosed(0, FALLBACK_POINT_COUNT)
                .mapToObj(index -> {
                    double ratio = index / (double) FALLBACK_POINT_COUNT;
                    double latitude = originStop.getLatitude()
                            + ((destinationStop.getLatitude() - originStop.getLatitude()) * ratio);
                    double longitude = originStop.getLongitude()
                            + ((destinationStop.getLongitude() - originStop.getLongitude()) * ratio);
                    return new RoutePathPointDTO(latitude, longitude);
                })
                .toList();

        int estimatedDistanceMeters = estimateDistanceMeters(originStop, destinationStop);
        int estimatedDurationSeconds = Math.max(180, (int) Math.round(estimatedDistanceMeters / 9.5));

        RoutingAlternativeResult fallbackAlternative = new RoutingAlternativeResult(
                routePath,
                estimatedDistanceMeters,
                estimatedDurationSeconds,
                FALLBACK_PROVIDER,
                "Dogrusal yedek rota"
        );

        return new RoutingResult(List.of(fallbackAlternative), FALLBACK_PROVIDER);
    }

    private RoutingAlternativeResult toAlternative(OsrmRoute route) {
        if (route.geometry() == null || route.geometry().coordinates() == null || route.geometry().coordinates().isEmpty()) {
            throw new IllegalStateException("OSRM returned an empty route geometry");
        }

        List<RoutePathPointDTO> routePath = route.geometry().coordinates().stream()
                .filter(coordinate -> coordinate.size() >= 2)
                .map(coordinate -> new RoutePathPointDTO(coordinate.get(1), coordinate.get(0)))
                .toList();

        if (routePath.size() < 2) {
            throw new IllegalStateException("OSRM route geometry is not usable");
        }

        String label = route.distance() == 0
                ? "Rota"
                : String.format(
                Locale.US,
                "%d dk / %.1f km",
                (int) Math.round(route.duration() / 60d),
                route.distance() / 1000d
        );

        return new RoutingAlternativeResult(
                routePath,
                (int) Math.round(route.distance()),
                (int) Math.round(route.duration()),
                PRIMARY_PROVIDER,
                label
        );
    }

    private int estimateDistanceMeters(VirtualStop originStop, VirtualStop destinationStop) {
        double latitudeDistanceKm = (originStop.getLatitude() - destinationStop.getLatitude()) * 111d;
        double longitudeDistanceKm = (originStop.getLongitude() - destinationStop.getLongitude())
                * (111d * Math.cos(Math.toRadians((originStop.getLatitude() + destinationStop.getLatitude()) / 2d)));
        return (int) Math.round(Math.hypot(latitudeDistanceKm, longitudeDistanceKm) * 1_000d);
    }

    private record OsrmRouteResponse(List<OsrmRoute> routes) {
    }

    private record OsrmRoute(double distance, double duration, OsrmGeometry geometry) {
    }

    private record OsrmGeometry(List<List<Double>> coordinates) {
    }
}
