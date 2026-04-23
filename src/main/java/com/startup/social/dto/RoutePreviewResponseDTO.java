package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class RoutePreviewResponseDTO {
    private String context;
    private Long originStopId;
    private String originStopName;
    private Double originLatitude;
    private Double originLongitude;
    private Long destinationStopId;
    private String destinationStopName;
    private Double destinationLatitude;
    private Double destinationLongitude;
    private Integer routeDistanceMeters;
    private Integer routeDurationSeconds;
    private String routingProvider;
    private List<RoutePathPointDTO> routePath;
    private Integer selectedAlternativeIndex;
    private List<RouteAlternativeDTO> alternatives;
}
