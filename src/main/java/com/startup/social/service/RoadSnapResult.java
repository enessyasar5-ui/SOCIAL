package com.startup.social.service;

public record RoadSnapResult(
        double latitude,
        double longitude,
        String provider,
        boolean snappedToRoad
) {
}
