package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class RouteOfferRequestDTO {
    private String context;
    private LocalDateTime departureTime;
    private Long originStopId;
    private Long destinationStopId;
    private int availableSeats;
    private boolean companyOnly;
    private Long eventId;
    private Integer selectedAlternativeIndex;
    private String notes;
}
