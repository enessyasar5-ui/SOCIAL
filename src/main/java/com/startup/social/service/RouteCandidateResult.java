package com.startup.social.service;

import java.util.List;

public record RouteCandidateResult(
        String candidateKey,
        String label,
        RouteGeometryResult geometry,
        int coveredStopCount,
        List<Long> coveredStopIds,
        List<String> coveredStopNames,
        String warning
) {
}
