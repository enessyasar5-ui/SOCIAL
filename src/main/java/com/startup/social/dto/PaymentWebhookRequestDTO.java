package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PaymentWebhookRequestDTO {
    private String conversationId;
    private String status;
    private String providerPaymentId;
}
