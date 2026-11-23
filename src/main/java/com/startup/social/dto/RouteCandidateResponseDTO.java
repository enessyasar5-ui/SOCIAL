package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class RouteCandidateResponseDTO {
    private String candidateKey;
    private String label;
    private String routeEncodedPolyline;
    private List<RouteGeometryPointDTO> routePath;
    private Integer distanceMeters;
    private Integer durationSeconds;
    private String source;
    private int coveredStopCount;
    private List<Long> coveredStopIds;
    private List<String> coveredStopNames;
    private String warning;
    // Google'ın önerdiği rota (varsayılan seçili; diğerleri haritada silik gösterilir)
    private boolean recommended;
    // How many OPEN passenger intents fall within this candidate's route corridor
    private int nearbyIntentCount;
}
