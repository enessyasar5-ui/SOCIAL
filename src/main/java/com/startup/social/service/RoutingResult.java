package com.startup.social.service;

import com.startup.social.dto.RoutePathPointDTO;

import java.util.List;

public record RoutingResult(
        List<RoutingAlternativeResult> alternatives,
        String routingProvider
) {
    public RoutingAlternativeResult primaryAlternative() {
        return resolveAlternative(0);
    }

    public RoutingAlternativeResult resolveAlternative(Integer selectedIndex) {
        if (alternatives == null || alternatives.isEmpty()) {
            throw new IllegalStateException("At least one routing alternative is required");
        }

        int safeIndex = selectedIndex == null ? 0 : Math.max(0, Math.min(selectedIndex, alternatives.size() - 1));
        return alternatives.get(safeIndex);
    }

    public List<RoutePathPointDTO> routePath() {
        return primaryAlternative().routePath();
    }

    public int routeDistanceMeters() {
        return primaryAlternative().routeDistanceMeters();
    }

    public int routeDurationSeconds() {
        return primaryAlternative().routeDurationSeconds();
    }
}
