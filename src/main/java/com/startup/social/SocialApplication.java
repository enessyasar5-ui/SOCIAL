package com.startup.social;

import com.startup.social.entity.Company;
import com.startup.social.entity.CompanyMembership;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.DriverApplicationStatus;
import com.startup.social.entity.DriverProfile;
import com.startup.social.entity.Event;
import com.startup.social.entity.EventPaymentMode;
import com.startup.social.entity.EventVisibility;
import com.startup.social.entity.RideRequest;
import com.startup.social.entity.RouteOffer;
import com.startup.social.entity.StopType;
import com.startup.social.entity.Subscription;
import com.startup.social.entity.SubscriptionPlan;
import com.startup.social.entity.User;
import com.startup.social.entity.VehicleProfile;
import com.startup.social.entity.Venue;
import com.startup.social.entity.VirtualStop;
import com.startup.social.repository.CompanyMembershipRepository;
import com.startup.social.repository.CompanyRepository;
import com.startup.social.repository.DriverPointTransactionRepository;
import com.startup.social.repository.DriverProfileRepository;
import com.startup.social.repository.EventRepository;
import com.startup.social.repository.RideRequestRepository;
import com.startup.social.repository.RouteOfferRepository;
import com.startup.social.repository.SubscriptionPlanRepository;
import com.startup.social.repository.SubscriptionRepository;
import com.startup.social.repository.UserRepository;
import com.startup.social.repository.VehicleProfileRepository;
import com.startup.social.repository.VenueRepository;
import com.startup.social.repository.VirtualStopRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@SpringBootApplication
public class SocialApplication {

    private static final Set<String> LEGACY_SEEDED_ROUTE_NOTES = Set.of(
            "Open network ride for subscribers",
            "Company shuttle style shared ride",
            "Sabah Bornova yonune giden paylasimli rota",
            "Ege Universitesi tarafina sabah cikisi",
            "Menemen - Cigli - Bornova sabah hatti",
            "Cigli Itfaiye ve Canakkale Asfalti uzerinden Bornova kampus servisi",
            "Cigli cevresinden toplayip Bornova kampuse ilerleyen yakin rota"
    );

    public static void main(String[] args) {
        SpringApplication.run(SocialApplication.class, args);
    }

    @Bean
    CommandLineRunner seedData(CompanyRepository companyRepository,
                               CompanyMembershipRepository companyMembershipRepository,
                               VenueRepository venueRepository,
                               EventRepository eventRepository,
                               UserRepository userRepository,
                               DriverProfileRepository driverProfileRepository,
                               VehicleProfileRepository vehicleProfileRepository,
                               VirtualStopRepository virtualStopRepository,
                               RouteOfferRepository routeOfferRepository,
                               RideRequestRepository rideRequestRepository,
                               DriverPointTransactionRepository driverPointTransactionRepository,
                               SubscriptionPlanRepository subscriptionPlanRepository,
                               SubscriptionRepository subscriptionRepository,
                               PasswordEncoder passwordEncoder) {
        return args -> {
            Company company = companyRepository.findByCode("KORDSA").orElseGet(() -> {
                Company newCompany = new Company();
                newCompany.setName("Kordsa");
                newCompany.setCode("KORDSA");
                newCompany.setDescription("Employee social and transport ecosystem");
                return companyRepository.save(newCompany);
            });

            Venue venue = venueRepository.count() > 0
                    ? venueRepository.findAll().get(0)
                    : venueRepository.save(createVenue());

            SubscriptionPlan weeklyPlan = subscriptionPlanRepository.findByName("Haftalik Ulasim")
                    .orElseGet(() -> createPlan(subscriptionPlanRepository, "Haftalik Ulasim", "WEEKLY", "149.99"));
            subscriptionPlanRepository.findByName("Aylik Ulasim")
                    .orElseGet(() -> createPlan(subscriptionPlanRepository, "Aylik Ulasim", "MONTHLY", "499.99"));

            User demoUser = userRepository.findByEmail("demo@kordsa.com")
                    .orElseGet(() -> userRepository.save(createUser(
                            "Demo Calisan",
                            "demo@kordsa.com",
                            "05550000001",
                            passwordEncoder.encode("123456")
                    )));

            User driverUser = userRepository.findByEmail("driver@kordsa.com")
                    .orElseGet(() -> userRepository.save(createUser(
                            "Demo Surucu",
                            "driver@kordsa.com",
                            "05550000002",
                            passwordEncoder.encode("123456")
                    )));

            ensureMembership(companyMembershipRepository, demoUser, company, "Urun", "Uzman");
            ensureMembership(companyMembershipRepository, driverUser, company, "Operasyon", "Surucu");
            ensureDriver(driverProfileRepository, vehicleProfileRepository, driverUser);
            ensureEvents(eventRepository, venue, company);
            ensureStops(virtualStopRepository, company, eventRepository);
            removeLegacySeedRoutes(routeOfferRepository, rideRequestRepository, driverPointTransactionRepository, driverUser);
            ensureDemoSubscription(subscriptionRepository, demoUser, weeklyPlan);
        };
    }

    private static Venue createVenue() {
        Venue venue = new Venue();
        venue.setName("After Office House");
        venue.setAddress("Maslak, Istanbul");
        venue.setContactEmail("hello@afteroffice.house");
        venue.setAcceptsDriverPoints(true);
        venue.setPointValueInTry(1);
        return venue;
    }

    private static SubscriptionPlan createPlan(SubscriptionPlanRepository repository,
                                               String name,
                                               String intervalType,
                                               String price) {
        SubscriptionPlan plan = new SubscriptionPlan();
        plan.setName(name);
        plan.setIntervalType(intervalType);
        plan.setPrice(new BigDecimal(price));
        plan.setActive(true);
        return repository.save(plan);
    }

    private static User createUser(String fullName, String email, String phone, String encodedPassword) {
        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPhone(phone);
        user.setPassword(encodedPassword);
        user.setRole("USER");
        user.setActiveContext(ContextType.INDIVIDUAL);
        return user;
    }

    private static void ensureMembership(CompanyMembershipRepository repository,
                                         User user,
                                         Company company,
                                         String department,
                                         String title) {
        if (repository.findFirstByUserIdAndActiveTrue(user.getId()).isPresent()) {
            return;
        }

        CompanyMembership membership = new CompanyMembership();
        membership.setUser(user);
        membership.setCompany(company);
        membership.setDepartment(department);
        membership.setEmployeeTitle(title);
        membership.setActive(true);
        repository.save(membership);
    }

    private static void ensureDriver(DriverProfileRepository driverProfileRepository,
                                     VehicleProfileRepository vehicleProfileRepository,
                                     User driverUser) {
        if (driverProfileRepository.findByUserId(driverUser.getId()).isPresent()) {
            return;
        }

        DriverProfile driverProfile = new DriverProfile();
        driverProfile.setUser(driverUser);
        driverProfile.setLicenseNumber("34DRIVER2026");
        driverProfile.setCompanyOnly(false);
        driverProfile.setManagedByCompany(true);
        driverProfile.setRewardProgramEnabled(false);
        driverProfile.setRewardPointsPerPassenger(0);
        driverProfile.setRewardPointBalance(0);
        driverProfile.setTotalRewardPointsEarned(0);
        driverProfile.setTotalRewardPointsSpent(0);
        driverProfile.setPointValueInTry(1);
        driverProfile.setStatus(DriverApplicationStatus.APPROVED);
        driverProfile.setApprovalNotes("Seeded approved driver");
        driverProfile.setUpdatedAt(LocalDateTime.now());
        DriverProfile savedProfile = driverProfileRepository.save(driverProfile);

        VehicleProfile vehicleProfile = new VehicleProfile();
        vehicleProfile.setDriverProfile(savedProfile);
        vehicleProfile.setPlateNumber("34ABC123");
        vehicleProfile.setSeatCount(3);
        vehicleProfile.setVehicleType("Sedan");
        vehicleProfile.setInsurancePolicyNumber("POLICY-2026-001");
        vehicleProfileRepository.save(vehicleProfile);
    }

    private static void ensureEvents(EventRepository eventRepository, Venue venue, Company company) {
        if (eventRepository.count() > 0) {
            return;
        }

        Event individualEvent = new Event();
        individualEvent.setTitle("After Office Networking");
        individualEvent.setDescription("Open networking night for employees and friends.");
        individualEvent.setEventDate(LocalDateTime.now().plusDays(5).withHour(19).withMinute(30));
        individualEvent.setCapacity(60);
        individualEvent.setPrepaidAmount(new BigDecimal("350.00"));
        individualEvent.setVenue(venue);
        individualEvent.setContext(ContextType.INDIVIDUAL);
        individualEvent.setVisibility(EventVisibility.PUBLIC);
        individualEvent.setPaymentMode(EventPaymentMode.USER_PAID);
        eventRepository.save(individualEvent);

        Event companyEvent = new Event();
        companyEvent.setTitle("Kordsa Townhall");
        companyEvent.setDescription("Internal company townhall and networking session.");
        companyEvent.setEventDate(LocalDateTime.now().plusDays(2).withHour(18).withMinute(0));
        companyEvent.setCapacity(120);
        companyEvent.setPrepaidAmount(BigDecimal.ZERO);
        companyEvent.setCompany(company);
        companyEvent.setContext(ContextType.COMPANY);
        companyEvent.setVisibility(EventVisibility.COMPANY);
        companyEvent.setPaymentMode(EventPaymentMode.COMPANY_SPONSORED);
        eventRepository.save(companyEvent);
    }

    private static void ensureStops(VirtualStopRepository virtualStopRepository,
                                    Company company,
                                    EventRepository eventRepository) {
        Event companyEvent = eventRepository.findAll().stream()
                .filter(event -> event.getContext() == ContextType.COMPANY)
                .findFirst()
                .orElse(null);

        upsertStop(virtualStopRepository, "Kadikoy Rihtim", StopType.PUBLIC, 40.9927, 29.0277, 200, null, null);
        upsertStop(virtualStopRepository, "Besiktas Iskele", StopType.PUBLIC, 41.0422, 29.0055, 200, null, null);
        upsertStop(virtualStopRepository, "Kordsa Genel Merkez", StopType.COMPANY, 41.1106, 29.0192, 180, company, null);
        upsertStop(virtualStopRepository, "Maslak Pickup", StopType.COMPANY, 41.1118, 29.0218, 180, company, null);

        upsertStop(virtualStopRepository, "Menemen Gar", StopType.PUBLIC, 38.6076, 27.0703, 200, null, null);
        upsertStop(virtualStopRepository, "Menemen Devlet Hastanesi", StopType.PUBLIC, 38.5991, 27.0775, 180, null, null);
        upsertStop(virtualStopRepository, "Cigli Koprualti", StopType.PUBLIC, 38.4962, 27.0742, 180, null, null);
        upsertStop(virtualStopRepository, "Cigli Itfaiye", StopType.PUBLIC, 38.4902, 27.0831, 180, null, null);
        upsertStop(virtualStopRepository, "Atasehir Kavsagi", StopType.PUBLIC, 38.4868, 27.0994, 160, null, null);
        upsertStop(virtualStopRepository, "Canakkale Asfalti", StopType.PUBLIC, 38.4841, 27.1128, 160, null, null);
        upsertStop(virtualStopRepository, "Naldoken Merkez", StopType.PUBLIC, 38.4766, 27.1768, 180, null, null);
        upsertStop(virtualStopRepository, "Bornova Metro", StopType.PUBLIC, 38.4667, 27.2145, 180, null, null);
        upsertStop(virtualStopRepository, "Ege Universitesi Hastane", StopType.PUBLIC, 38.4589, 27.2231, 160, null, null);
        upsertStop(virtualStopRepository, "Bornova Kampus", StopType.COMPANY, 38.4682, 27.2164, 180, company, null);
        upsertStop(virtualStopRepository, "Cigli Aktarma", StopType.COMPANY, 38.4939, 27.0786, 160, company, null);
        upsertStop(virtualStopRepository, "Anadolu Caddesi Giris", StopType.COMPANY, 38.4808, 27.1372, 160, company, null);

        if (companyEvent != null) {
            upsertStop(virtualStopRepository, "Townhall Salonu", StopType.EVENT, 41.1098, 29.0189, 120, company, companyEvent);
        }
    }

    private static void upsertStop(VirtualStopRepository virtualStopRepository,
                                   String name,
                                   StopType stopType,
                                   double latitude,
                                   double longitude,
                                   int radiusMeters,
                                   Company company,
                                   Event event) {
        VirtualStop stop = virtualStopRepository.findFirstByName(name)
                .orElseGet(() -> createStop(name, stopType, latitude, longitude, radiusMeters, company, event));

        stop.setName(name);
        stop.setStopType(stopType);
        stop.setLatitude(latitude);
        stop.setLongitude(longitude);
        stop.setRadiusMeters(radiusMeters);
        stop.setActive(true);
        stop.setCompany(company);
        stop.setEvent(event);
        virtualStopRepository.save(stop);
    }

    private static VirtualStop createStop(String name,
                                          StopType stopType,
                                          double latitude,
                                          double longitude,
                                          int radiusMeters,
                                          Company company,
                                          Event event) {
        VirtualStop stop = new VirtualStop();
        stop.setName(name);
        stop.setStopType(stopType);
        stop.setLatitude(latitude);
        stop.setLongitude(longitude);
        stop.setRadiusMeters(radiusMeters);
        stop.setActive(true);
        stop.setCompany(company);
        stop.setEvent(event);
        return stop;
    }

    private static void removeLegacySeedRoutes(RouteOfferRepository routeOfferRepository,
                                               RideRequestRepository rideRequestRepository,
                                               DriverPointTransactionRepository driverPointTransactionRepository,
                                               User driverUser) {
        List<RouteOffer> legacyRoutes = routeOfferRepository.findAllByOrderByDepartureTimeAsc().stream()
                .filter(route -> route.getDriver() != null && route.getDriver().getId() != null)
                .filter(route -> route.getDriver().getId().equals(driverUser.getId()))
                .filter(route -> LEGACY_SEEDED_ROUTE_NOTES.contains(route.getNotes()))
                .collect(Collectors.toList());

        if (legacyRoutes.isEmpty()) {
            return;
        }

        List<RideRequest> legacyRideRequests = legacyRoutes.stream()
                .flatMap(route -> rideRequestRepository.findAllByRouteOfferId(route.getId()).stream())
                .collect(Collectors.toList());

        List<Long> legacyRideRequestIds = legacyRideRequests.stream()
                .map(RideRequest::getId)
                .filter(id -> id != null)
                .collect(Collectors.toList());

        if (!legacyRideRequestIds.isEmpty()) {
            driverPointTransactionRepository.deleteAllByRideRequestIdIn(legacyRideRequestIds);
            rideRequestRepository.deleteAll(legacyRideRequests);
        }

        routeOfferRepository.deleteAll(legacyRoutes);
    }

    private static void ensureDemoSubscription(SubscriptionRepository subscriptionRepository,
                                               User user,
                                               SubscriptionPlan plan) {
        if (subscriptionRepository.findFirstByUserIdAndStatusOrderByEndDateDesc(user.getId(), "ACTIVE").isPresent()) {
            return;
        }

        Subscription subscription = new Subscription();
        subscription.setUser(user);
        subscription.setPlan(plan);
        subscription.setStatus("ACTIVE");
        subscription.setStartDate(LocalDateTime.now().minusDays(1));
        subscription.setEndDate(LocalDateTime.now().plusWeeks(2));
        subscriptionRepository.save(subscription);
    }
}
