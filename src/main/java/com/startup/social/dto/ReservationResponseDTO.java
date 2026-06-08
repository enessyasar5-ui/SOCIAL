package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;

@Getter
@Setter
public class ReservationResponseDTO {
    private Long id;
    private String status;
    private LocalDateTime createdAt;
    private String userName;
    private String eventTitle;
    private String venueName;
    private boolean paymentRequired;
    private java.math.BigDecimal amountToPay;
    private Long packageId;
    private String packageName;
    private boolean arrivalByCar;
}
