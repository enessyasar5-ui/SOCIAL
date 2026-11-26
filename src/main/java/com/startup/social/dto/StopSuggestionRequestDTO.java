package com.startup.social.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StopSuggestionRequestDTO {
    @Size(max = 120)
    private String name;
    @NotNull
    @DecimalMin("-90")
    @DecimalMax("90")
    private Double latitude;
    @NotNull
    @DecimalMin("-180")
    @DecimalMax("180")
    private Double longitude;
    private Long routeOfferId;
    @Size(max = 500)
    private String reason;
}
