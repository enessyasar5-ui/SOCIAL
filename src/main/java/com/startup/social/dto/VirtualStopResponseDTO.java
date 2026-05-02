package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VirtualStopResponseDTO {
    private Long id;
    private String name;
    private String stopType;
    private Double latitude;
    private Double longitude;
    private Integer radiusMeters;
    private boolean active;
    private boolean temporaryStop;
    private Long companyId;
    private String companyName;
    private Long eventId;
    private String eventTitle;
    private Long createdByUserId;
}
