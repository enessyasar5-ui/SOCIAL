package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RideRequestCreateRequestDTO {
    private Long routeOfferId;
    private Long originStopId;
    private Long destinationStopId;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private Double destinationLatitude;
    private Double destinationLongitude;
    private String pickupName;
    private String destinationName;
    private int requestedSeats;
    private Integer maxPickupWalkMeters;
    private Integer maxDestinationWalkMeters;
}
