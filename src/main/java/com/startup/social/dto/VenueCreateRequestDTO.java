package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VenueCreateRequestDTO {
    private String name;
    private String address;
    private String contactEmail;
    private Boolean acceptsDriverPoints;
    private Integer pointValueInTry;
}
