package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
public class EventCreateRequestDTO {
    private String title;
    private String description;
    private LocalDateTime eventDate;
    private int capacity;
    private BigDecimal prepaidAmount;
    private Long venueId;
    private Long companyId;
    private String context;
    private String visibility;
    private String paymentMode;
}
