package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RouteMatchRequestDTO {
    private String context;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private Double destinationLatitude;
    private Double destinationLongitude;
    private Integer requestedSeats;
    private Integer maxPickupWalkMeters;
    private Integer maxDestinationWalkMeters;
}
