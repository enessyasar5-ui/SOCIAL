package com.startup.social.service;

import com.startup.social.dto.RouteGeometryPointDTO;

import java.util.List;

public record RouteGeometryResult(
        String encodedPolyline,
        List<RouteGeometryPointDTO> routePath,
        Integer distanceMeters,
        Integer durationSeconds,
        String provider
) {
}
