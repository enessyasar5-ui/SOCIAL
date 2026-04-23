package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RoutePreviewRequestDTO {
    private String context;
    private Long originStopId;
    private Long destinationStopId;
}
