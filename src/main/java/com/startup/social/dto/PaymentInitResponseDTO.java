package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PaymentInitResponseDTO {
    private Long reservationId;
    private String conversationId;
    private String paymentProvider;
    private String status;
    private String paymentPageUrl;
}
