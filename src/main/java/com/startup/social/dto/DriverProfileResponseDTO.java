package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DriverProfileResponseDTO {
    private Long id;
    private String status;
    private String licenseNumber;
    private boolean companyOnly;
    private boolean managedByCompany;
    private boolean rewardProgramEnabled;
    private int rewardPointsPerPassenger;
    private int rewardPointBalance;
    private int totalRewardPointsEarned;
    private int totalRewardPointsSpent;
    private int pointValueInTry;
    private String plateNumber;
    private int seatCount;
    private String vehicleType;
    private String insurancePolicyNumber;
    private String approvalNotes;
}
