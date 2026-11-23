package com.startup.social.service;

import com.startup.social.dto.RouteGeometryPointDTO;

import java.util.List;

public record RouteGeometryResult(
        String encodedPolyline,
        List<RouteGeometryPointDTO> routePath,
        Integer distanceMeters,
        Integer durationSeconds,
        String provider,
        // Rotanın durak konamayan parçaları (otoyol/rampa). Bilinmiyorsa boş → her yere durak konabilir.
        List<NoStopRange> noStopRanges
) {

    public RouteGeometryResult {
        noStopRanges = noStopRanges == null ? List.of() : List.copyOf(noStopRanges);
    }

    public RouteGeometryResult(String encodedPolyline,
                               List<RouteGeometryPointDTO> routePath,
                               Integer distanceMeters,
                               Integer durationSeconds,
                               String provider) {
        this(encodedPolyline, routePath, distanceMeters, durationSeconds, provider, List.of());
    }
}
