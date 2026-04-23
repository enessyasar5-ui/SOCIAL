package com.startup.social.service;

import com.startup.social.dto.MeResponseDTO;
import com.startup.social.dto.UserResponseDTO;
import com.startup.social.entity.CompanyMembership;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.DriverProfile;
import com.startup.social.entity.Subscription;
import com.startup.social.entity.User;
import com.startup.social.repository.CompanyMembershipRepository;
import com.startup.social.repository.DriverProfileRepository;
import com.startup.social.repository.SubscriptionRepository;
import com.startup.social.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final CompanyMembershipRepository companyMembershipRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final SubscriptionRepository subscriptionRepository;

    public UserService(UserRepository userRepository,
                       CompanyMembershipRepository companyMembershipRepository,
                       DriverProfileRepository driverProfileRepository,
                       SubscriptionRepository subscriptionRepository) {
        this.userRepository = userRepository;
        this.companyMembershipRepository = companyMembershipRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.subscriptionRepository = subscriptionRepository;
    }

    public UserResponseDTO save(User user) {
        User savedUser = userRepository.save(user);
        return convertToDTO(savedUser);
    }

    public UserResponseDTO findById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found with id: " + id));
        return convertToDTO(user);
    }

    public List<UserResponseDTO> findAll() {
        return userRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || authentication.getName() == null
                || "anonymousUser".equalsIgnoreCase(authentication.getName())) {
            throw new IllegalArgumentException("Authenticated user not found");
        }

        return userRepository.findDetailedByEmail(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    @Transactional(readOnly = true)
    public MeResponseDTO getCurrentUserProfile() {
        return convertToMeDTO(getCurrentUser());
    }

    @Transactional
    public MeResponseDTO updateContext(String activeContext) {
        User user = getCurrentUser();
        ContextType contextType = ContextType.valueOf(activeContext.toUpperCase(Locale.ROOT));

        if (contextType == ContextType.COMPANY
                && !companyMembershipRepository.existsByUserIdAndActiveTrue(user.getId())) {
            throw new IllegalStateException("Company mode requires an active company membership");
        }

        user.setActiveContext(contextType);
        userRepository.save(user);
        return convertToMeDTO(user);
    }

    private UserResponseDTO convertToDTO(User user) {
        UserResponseDTO dto = new UserResponseDTO();
        dto.setId(user.getId());
        dto.setFullName(user.getFullName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        return dto;
    }

    private MeResponseDTO convertToMeDTO(User user) {
        MeResponseDTO dto = new MeResponseDTO();
        dto.setId(user.getId());
        dto.setFullName(user.getFullName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setRole(user.getRole());
        ContextType activeContext = user.getActiveContext() != null
                ? user.getActiveContext()
                : ContextType.INDIVIDUAL;
        dto.setActiveContext(activeContext.name());

        Optional<CompanyMembership> membership = user.getMemberships().stream()
                .filter(CompanyMembership::isActive)
                .findFirst();
        membership.ifPresent(companyMembership -> {
            dto.setCompanyId(companyMembership.getCompany().getId());
            dto.setCompanyName(companyMembership.getCompany().getName());
            dto.setDepartment(companyMembership.getDepartment());
            dto.setEmployeeTitle(companyMembership.getEmployeeTitle());
        });

        Optional<DriverProfile> driverProfile = Optional.ofNullable(user.getDriverProfile());
        driverProfile.ifPresentOrElse(profile -> {
            dto.setDriverStatus(profile.getStatus().name());
            dto.setDriverRewardProgramEnabled(profile.isRewardProgramEnabled());
            dto.setDriverRewardPointBalance(profile.getRewardPointBalance());
            dto.setDriverRewardPointsPerPassenger(profile.getRewardPointsPerPassenger());
            dto.setDriverPointValueInTry(profile.getPointValueInTry());
        }, () -> {
            dto.setDriverStatus("NOT_APPLIED");
            dto.setDriverRewardProgramEnabled(false);
            dto.setDriverRewardPointBalance(0);
            dto.setDriverRewardPointsPerPassenger(0);
            dto.setDriverPointValueInTry(DriverPointService.DEFAULT_POINT_VALUE_IN_TRY);
        });

        Optional<Subscription> activeSubscription = subscriptionRepository
                .findFirstByUserIdAndStatusOrderByEndDateDesc(user.getId(), "ACTIVE")
                .filter(subscription -> subscription.getEndDate().isAfter(java.time.LocalDateTime.now()));
        dto.setSubscriptionStatus(activeSubscription.map(Subscription::getStatus).orElse("INACTIVE"));
        return dto;
    }
}
