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
    private Double originLatitude;
    private Double originLongitude;
    private String originName;
    private Long destinationStopId;
    private Double destinationLatitude;
    private Double destinationLongitude;
    private String destinationName;
    private int availableSeats;
    private boolean companyOnly;
    private Long eventId;
    private String notes;
    private String selectedCandidateKey;
}
