package com.startup.social.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DriverApplicationRequestDTO {
    @NotBlank(message = "Ehliyet numarasi zorunludur")
    @Size(max = 40)
    private String licenseNumber;
    private boolean companyOnly;
    private boolean managedByCompany;
    @Min(value = 0, message = "Puan negatif olamaz")
    @Max(value = 100, message = "Yolcu basina en fazla 100 puan")
    private Integer rewardPointsPerPassenger;
    @NotBlank(message = "Plaka zorunludur")
    @Size(max = 15)
    private String plateNumber;
    @Min(value = 1, message = "Koltuk sayisi en az 1 olmalidir")
    @Max(value = 8, message = "Koltuk sayisi en fazla 8 olabilir")
    private int seatCount;
    @NotBlank(message = "Arac tipi zorunludur")
    @Size(max = 40)
    private String vehicleType;
    @Size(max = 80)
    private String brandModel;
    @Size(max = 30)
    private String color;
    @NotBlank(message = "Sigorta police numarasi zorunludur")
    @Size(max = 40)
    private String insurancePolicyNumber;
}
