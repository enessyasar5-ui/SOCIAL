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
    private String routeEncodedPolyline;
    private List<RouteGeometryPointDTO> routePath;
    private Integer routeDistanceMeters;
    private Integer routeDurationSeconds;
    private String routingProvider;
    private LocalDateTime routingComputedAt;
    private int coveredStopCount;
    private List<Long> coveredStopIds;
    private String routeCandidateSource;
    private String routeCandidateWarning;
    private Long activeTripId;
    private String activeTripStatus;
    private LocalDateTime activeTripStartedAt;
    private boolean activeForPassengers;
    private int driverRewardPointBalance;
    private int rewardPointsPerPassenger;
    private int estimatedRewardPoints;
    private String notes;
}
