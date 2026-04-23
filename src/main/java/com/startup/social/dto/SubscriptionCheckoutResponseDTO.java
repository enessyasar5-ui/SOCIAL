package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SubscriptionCheckoutResponseDTO {
    private Long subscriptionId;
    private String conversationId;
    private String status;
    private String checkoutUrl;
}
