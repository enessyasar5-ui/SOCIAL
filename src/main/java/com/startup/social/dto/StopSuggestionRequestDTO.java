package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StopSuggestionRequestDTO {
    private String name;
    private Double latitude;
    private Double longitude;
    private Long routeOfferId;
    private String reason;
}
