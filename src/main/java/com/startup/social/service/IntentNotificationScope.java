package com.startup.social.service;

import com.startup.social.entity.CompanyMembership;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.RouteOffer;
import com.startup.social.entity.User;
import com.startup.social.repository.CompanyMembershipRepository;
import com.startup.social.repository.DriverProfileRepository;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Yolcu niyeti/durak bildirimlerinin KIME gidecegini tek yerde belirler.
 * <ul>
 *   <li>Kanal sürücünün profil ID'sidir: {@code /topic/driver/{driverProfileId}/passenger-intents}.
 *       Abonelik yetkisi {@code TopicSubscriptionGuard} tarafindan ayni kurala gore denetlenir.</li>
 *   <li>Kurumsal baglamda bildirim yalnizca ayni sirketin sürücüsüne gider.</li>
 * </ul>
 */
@Component
public class IntentNotificationScope {

    private final DriverProfileRepository driverProfileRepository;
    private final CompanyMembershipRepository companyMembershipRepository;

    public IntentNotificationScope(DriverProfileRepository driverProfileRepository,
                                   CompanyMembershipRepository companyMembershipRepository) {
        this.driverProfileRepository = driverProfileRepository;
        this.companyMembershipRepository = companyMembershipRepository;
    }

    public static String driverIntentTopic(Long driverProfileId) {
        return "/topic/driver/" + driverProfileId + "/passenger-intents";
    }

    /** Rotanin sürücüsüne ait bildirim kanali; sürücü profili yoksa bos. */
    public Optional<String> topicForRouteDriver(RouteOffer route) {
        if (route == null || route.getDriver() == null) {
            return Optional.empty();
        }
        return driverProfileRepository.findByUserId(route.getDriver().getId())
                .map(profile -> driverIntentTopic(profile.getId()));
    }

    /** Yolcu, verilen baglamda bu rotanin sürücüsüne bildirim gönderebilir mi? */
    public boolean passengerMayReach(User passenger, ContextType passengerContext, RouteOffer route) {
        if (route == null || passenger == null || route.getContext() != passengerContext) {
            return false;
        }
        if (passengerContext == ContextType.COMPANY) {
            Optional<CompanyMembership> membership =
                    companyMembershipRepository.findFirstByUserIdAndActiveTrue(passenger.getId());
            return membership.isPresent()
                    && route.getCompany() != null
                    && route.getCompany().getId().equals(membership.get().getCompany().getId());
        }
        return !route.isCompanyOnly();
    }
}
