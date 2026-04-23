package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
public class EventResponseDTO {
    private Long id;
    private String title;
    private String description;
    private LocalDateTime eventDate;
    private int capacity;
    private BigDecimal prepaidAmount;
    private Long venueId;
    private String venueName;
    private Long companyId;
    private String companyName;
    private String context;
    private String visibility;
    private String paymentMode;
}
