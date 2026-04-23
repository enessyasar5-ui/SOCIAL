package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class RideRequestResponseDTO {
    private Long id;
    private Long routeOfferId;
    private String routeContext;
    private LocalDateTime routeDepartureTime;
    private String companyName;
    private Long driverId;
    private Long passengerId;
    private String passengerName;
    private String status;
    private String driverName;
    private Long originStopId;
    private String originStopName;
    private Double originLatitude;
    private Double originLongitude;
    private Long destinationStopId;
    private String destinationStopName;
    private Double destinationLatitude;
    private Double destinationLongitude;
    private Long routeOriginStopId;
    private String routeOriginStopName;
    private Double routeOriginLatitude;
    private Double routeOriginLongitude;
    private Long routeDestinationStopId;
    private String routeDestinationStopName;
    private Double routeDestinationLatitude;
    private Double routeDestinationLongitude;
    private int requestedSeats;
    private LocalDateTime createdAt;
    private int driverRewardPointsAwarded;
    private int driverRewardPointBalance;
}
