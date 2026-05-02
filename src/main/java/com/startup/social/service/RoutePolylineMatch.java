package com.startup.social.service;

public record RoutePolylineMatch(
        double latitude,
        double longitude,
        int distanceMeters,
        int offsetMeters
) {
}
