package com.startup.social.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DriverPointRedemptionRequestDTO {
    @NotNull(message = "Mekan zorunludur")
    private Long venueId;
    @Min(value = 1, message = "Puan en az 1 olmalidir")
    @Max(value = 100000)
    private int points;
    @Size(max = 300)
    private String note;
}
