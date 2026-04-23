package com.startup.social.service;

import com.startup.social.dto.DriverApplicationRequestDTO;
import com.startup.social.dto.DriverPointRedemptionRequestDTO;
import com.startup.social.dto.DriverProfileResponseDTO;
import com.startup.social.entity.DriverApplicationStatus;
import com.startup.social.entity.DriverProfile;
import com.startup.social.entity.User;
import com.startup.social.entity.VehicleProfile;
import com.startup.social.repository.DriverProfileRepository;
import com.startup.social.repository.VehicleProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class DriverService {

    private final DriverProfileRepository driverProfileRepository;
    private final VehicleProfileRepository vehicleProfileRepository;
    private final DriverPointService driverPointService;

    public DriverService(DriverProfileRepository driverProfileRepository,
                         VehicleProfileRepository vehicleProfileRepository,
                         DriverPointService driverPointService) {
        this.driverProfileRepository = driverProfileRepository;
        this.vehicleProfileRepository = vehicleProfileRepository;
        this.driverPointService = driverPointService;
    }

    @Transactional
    public DriverProfileResponseDTO apply(User user, DriverApplicationRequestDTO request) {
        DriverProfile driverProfile = driverProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    DriverProfile profile = new DriverProfile();
                    profile.setUser(user);
                    return profile;
                });

        driverProfile.setLicenseNumber(request.getLicenseNumber());
        driverProfile.setCompanyOnly(request.isCompanyOnly());
        driverProfile.setManagedByCompany(request.isManagedByCompany());
        driverProfile.setStatus(DriverApplicationStatus.PENDING_REVIEW);
        driverProfile.setApprovalNotes("Awaiting manual review");
        driverPointService.configureRewardProgram(driverProfile, request.getRewardPointsPerPassenger());
        driverProfile.setUpdatedAt(LocalDateTime.now());
        DriverProfile savedProfile = driverProfileRepository.save(driverProfile);

        VehicleProfile vehicleProfile = savedProfile.getVehicleProfile();
        if (vehicleProfile == null) {
            vehicleProfile = new VehicleProfile();
            vehicleProfile.setDriverProfile(savedProfile);
        }
        vehicleProfile.setPlateNumber(request.getPlateNumber());
        vehicleProfile.setSeatCount(request.getSeatCount());
        vehicleProfile.setVehicleType(request.getVehicleType());
        vehicleProfile.setInsurancePolicyNumber(request.getInsurancePolicyNumber());
        vehicleProfileRepository.save(vehicleProfile);

        savedProfile.setVehicleProfile(vehicleProfile);
        return toResponse(savedProfile);
    }

    @Transactional(readOnly = true)
    public DriverProfileResponseDTO getMyProfile(User user) {
        DriverProfile profile = driverProfileRepository.findByUserId(user.getId())
                .orElse(null);
        if (profile == null) {
            DriverProfileResponseDTO dto = new DriverProfileResponseDTO();
            dto.setStatus(DriverApplicationStatus.NOT_APPLIED.name());
            dto.setApprovalNotes("No driver application has been submitted yet");
            dto.setPointValueInTry(DriverPointService.DEFAULT_POINT_VALUE_IN_TRY);
            return dto;
        }
        return toResponse(profile);
    }

    @Transactional
    public DriverProfileResponseDTO updateStatus(Long id, DriverApplicationStatus status) {
        DriverProfile profile = driverProfileRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Driver profile not found with id: " + id));
        profile.setStatus(status);
        profile.setUpdatedAt(LocalDateTime.now());
        profile.setApprovalNotes(status == DriverApplicationStatus.APPROVED
                ? "Driver approved"
                : "Driver status updated to " + status.name());
        return toResponse(driverProfileRepository.save(profile));
    }

    @Transactional
    public DriverProfileResponseDTO redeemPoints(User user, DriverPointRedemptionRequestDTO request) {
        return toResponse(driverPointService.redeemPoints(user, request));
    }

    public DriverProfileResponseDTO toResponse(DriverProfile profile) {
        DriverProfileResponseDTO dto = new DriverProfileResponseDTO();
        dto.setId(profile.getId());
        dto.setStatus(profile.getStatus().name());
        dto.setLicenseNumber(profile.getLicenseNumber());
        dto.setCompanyOnly(profile.isCompanyOnly());
        dto.setManagedByCompany(profile.isManagedByCompany());
        dto.setRewardProgramEnabled(profile.isRewardProgramEnabled());
        dto.setRewardPointsPerPassenger(profile.getRewardPointsPerPassenger());
        dto.setRewardPointBalance(profile.getRewardPointBalance());
        dto.setTotalRewardPointsEarned(profile.getTotalRewardPointsEarned());
        dto.setTotalRewardPointsSpent(profile.getTotalRewardPointsSpent());
        dto.setPointValueInTry(profile.getPointValueInTry());
        dto.setApprovalNotes(profile.getApprovalNotes());
        if (profile.getVehicleProfile() != null) {
            dto.setPlateNumber(profile.getVehicleProfile().getPlateNumber());
            dto.setSeatCount(profile.getVehicleProfile().getSeatCount());
            dto.setVehicleType(profile.getVehicleProfile().getVehicleType());
            dto.setInsurancePolicyNumber(profile.getVehicleProfile().getInsurancePolicyNumber());
        }
        return dto;
    }
}
