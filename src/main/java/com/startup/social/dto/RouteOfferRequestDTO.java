package com.startup.social.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class RouteOfferRequestDTO {
    @NotBlank(message = "Rota baglami zorunludur")
    private String context;
    private LocalDateTime departureTime;
    private Long originStopId;
    private Double originLatitude;
    private Double originLongitude;
    @Size(max = 120)
    private String originName;
    private Long destinationStopId;
    private Double destinationLatitude;
    private Double destinationLongitude;
    @Size(max = 120)
    private String destinationName;
    @Min(value = 0, message = "Koltuk sayisi negatif olamaz")
    @Max(value = 6, message = "En fazla 6 koltuk olabilir")
    private int availableSeats;
    private boolean companyOnly;
    private Long eventId;
    @Size(max = 500)
    private String notes;
    private String selectedCandidateKey;
}
