package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DriverApplicationRequestDTO {
    private String licenseNumber;
    private boolean companyOnly;
    private boolean managedByCompany;
    private Integer rewardPointsPerPassenger;
    private String plateNumber;
    private int seatCount;
    private String vehicleType;
    private String brandModel;
    private String color;
    private String insurancePolicyNumber;
}
