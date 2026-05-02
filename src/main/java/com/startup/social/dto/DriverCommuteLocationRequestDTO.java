package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DriverCommuteLocationRequestDTO {
    private String homeAddress;
    private String homePlaceId;
    private Double homeLatitude;
    private Double homeLongitude;
    private String workAddress;
    private String workPlaceId;
    private Double workLatitude;
    private Double workLongitude;
}
