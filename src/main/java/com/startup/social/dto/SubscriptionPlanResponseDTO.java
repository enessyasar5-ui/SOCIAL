package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class SubscriptionPlanResponseDTO {
    private Long id;
    private String name;
    private String intervalType;
    private BigDecimal price;
}
