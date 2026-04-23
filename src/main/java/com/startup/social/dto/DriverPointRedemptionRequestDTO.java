package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DriverPointRedemptionRequestDTO {
    private Long venueId;
    private int points;
    private String note;
}
