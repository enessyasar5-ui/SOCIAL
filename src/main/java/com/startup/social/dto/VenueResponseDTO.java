package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VenueResponseDTO {
    private Long id;
    private String name;
    private String address;
    private String contactEmail;
    private boolean acceptsDriverPoints;
    private int pointValueInTry;
}
