package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MeResponseDTO {
    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private String role;
    private String activeContext;
    private Long companyId;
    private String companyName;
    private String department;
    private String employeeTitle;
    private String driverStatus;
    private boolean driverRewardProgramEnabled;
    private int driverRewardPointBalance;
    private int driverRewardPointsPerPassenger;
    private int driverPointValueInTry;
    private String subscriptionStatus;
}
