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
    private String plateNumber;
    private int seatCount;
    private String vehicleType;
    private String brandModel;
    private String color;
    private String insurancePolicyNumber;
    private String approvalNotes;
    private String homeAddress;
    private String homePlaceId;
    private Double homeLatitude;
    private Double homeLongitude;
    private Double homeSnappedLatitude;
    private Double homeSnappedLongitude;
    private String workAddress;
    private String workPlaceId;
    private Double workLatitude;
    private Double workLongitude;
    private Double workSnappedLatitude;
    private Double workSnappedLongitude;
}
