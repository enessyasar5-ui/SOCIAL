package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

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
    private String type;
    /** Aktif (PENDING/APPROVED/AWAITING_PAYMENT/CONFIRMED) rezervasyon sayısı — gerçek doluluk. */
    private int reservedCount;
    /** capacity - reservedCount (negatif olmaz). */
    private int remainingCapacity;
    private List<EventPackageDTO> packages = new ArrayList<>();
    private String chainLabel;
    private List<EventStageDTO> stages = new ArrayList<>();
}
