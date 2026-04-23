package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RideRequestCreateRequestDTO {
    private Long routeOfferId;
    private Long originStopId;
    private Long destinationStopId;
    private int requestedSeats;
}
