package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class EventPackageDTO {
    private Long id;
    private String name;
    private String description;
    private BigDecimal price;
    private boolean recommended;
}
