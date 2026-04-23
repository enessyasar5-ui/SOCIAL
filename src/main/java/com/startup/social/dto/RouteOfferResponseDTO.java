package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
public class RouteOfferResponseDTO {
    private Long id;
    private Long driverId;
    private String context;
    private String driverName;
    private String companyName;
    private Long originStopId;
    private String originStopName;
    private Double originLatitude;
    private Double originLongitude;
    private Long destinationStopId;
    private String destinationStopName;
    private Double destinationLatitude;
    private Double destinationLongitude;
    private LocalDateTime departureTime;
    private int availableSeats;
    private boolean companyOnly;
    private Integer routeDistanceMeters;
    private Integer routeDurationSeconds;
    private String routingProvider;
    private List<RoutePathPointDTO> routePath;
    private String notes;
}
