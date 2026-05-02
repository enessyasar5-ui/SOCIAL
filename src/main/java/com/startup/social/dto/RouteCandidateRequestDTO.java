package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RouteCandidateRequestDTO {
    private String context;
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
}
