package com.startup.social.service;

import com.startup.social.dto.RoutePathPointDTO;

import java.util.List;

public record RoutingAlternativeResult(
        List<RoutePathPointDTO> routePath,
        int routeDistanceMeters,
        int routeDurationSeconds,
        String routingProvider,
        String label
) {
}
