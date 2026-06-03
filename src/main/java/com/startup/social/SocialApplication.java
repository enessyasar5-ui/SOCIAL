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
import com.startup.social.entity.RideRequestStatus;
import com.startup.social.entity.RouteOffer;
import com.startup.social.entity.StopType;
import com.startup.social.entity.Subscription;
import com.startup.social.entity.SubscriptionPlan;
import com.startup.social.entity.TripSession;
import com.startup.social.entity.TripSessionStatus;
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
import com.startup.social.repository.StopSuggestionRepository;
import com.startup.social.repository.SubscriptionPlanRepository;
import com.startup.social.repository.SubscriptionRepository;
import com.startup.social.repository.TripSessionRepository;
import com.startup.social.repository.UserRepository;
import com.startup.social.repository.VehicleProfileRepository;
import com.startup.social.repository.VenueRepository;
import com.startup.social.repository.VirtualStopRepository;
import org.springframework.beans.factory.annotation.Value;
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
    private static final Set<String> LEGACY_SCENARIO_PASSENGER_EMAILS = Set.of(
            "yolcu.cigli@kordsa.com",
            "yolcu.ayyildiz@kordsa.com",
            "yolcu.alaybey@kordsa.com"
    );
    private static final Set<String> TRANSPORT_DEMO_USER_EMAILS = Set.of(
            "driver@kordsa.com",
            "driver800@kordsa.com",
            "yolcu.cigli@kordsa.com",
            "yolcu.ayyildiz@kordsa.com",
            "yolcu.alaybey@kordsa.com",
            "yolcu.bayrakli@kordsa.com",
            "yolcu.koprualti@kordsa.com",
            "yolcu.anadolu@kordsa.com",
            "yolcu.bornova@kordsa.com"
    );
    private static final String ROUTE_800_PATH_JSON = """
            [
              {"latitude":38.607600,"longitude":27.070300},
              {"latitude":38.599100,"longitude":27.077500},
              {"latitude":38.544700,"longitude":27.070800},
              {"latitude":38.512400,"longitude":27.067900},
              {"latitude":38.493200,"longitude":27.057800},
              {"latitude":38.496200,"longitude":27.074200},
              {"latitude":38.490200,"longitude":27.083100},
              {"latitude":38.484700,"longitude":27.102600},
              {"latitude":38.484100,"longitude":27.112800},
              {"latitude":38.480800,"longitude":27.137200},
              {"latitude":38.464172,"longitude":27.162386},
              {"latitude":38.476600,"longitude":27.176800},
              {"latitude":38.471400,"longitude":27.216700},
              {"latitude":38.449085,"longitude":27.204824}
            ]
            """;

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
                               TripSessionRepository tripSessionRepository,
                               StopSuggestionRepository stopSuggestionRepository,
                               DriverPointTransactionRepository driverPointTransactionRepository,
                               SubscriptionPlanRepository subscriptionPlanRepository,
                               SubscriptionRepository subscriptionRepository,
                               PasswordEncoder passwordEncoder,
                               @Value("${app.seed.transport-demo.enabled:false}") boolean transportDemoSeedEnabled) {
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

            ensureMembership(companyMembershipRepository, demoUser, company, "Urun", "Uzman");
            ensureEvents(eventRepository, venue, company);
            ensureStops(virtualStopRepository, company, eventRepository);
            ensureActiveSubscription(subscriptionRepository, demoUser, weeklyPlan);

            if (!transportDemoSeedEnabled) {
                return;
            }

            cleanupTransportDemoData(
                    userRepository,
                    companyMembershipRepository,
                    driverProfileRepository,
                    subscriptionRepository,
                    stopSuggestionRepository,
                    routeOfferRepository,
                    rideRequestRepository,
                    tripSessionRepository,
                    driverPointTransactionRepository,
                    virtualStopRepository
            );

            User driverUser = userRepository.findByEmail("driver@kordsa.com")
                    .orElseGet(() -> userRepository.save(createUser(
                            "Demo Surucu",
                            "driver@kordsa.com",
                            "05550000002",
                            passwordEncoder.encode("123456")
                    )));

            User route800Driver = userRepository.findByEmail("driver800@kordsa.com")
                    .orElseGet(() -> userRepository.save(createUser(
                            "800 Hat Surucusu",
                            "driver800@kordsa.com",
                            "05550000080",
                            passwordEncoder.encode("123456")
                    )));

            User koprualtiPassenger = userRepository.findByEmail("yolcu.koprualti@kordsa.com")
                    .orElseGet(() -> userRepository.save(createUser(
                            "Koprualti Test Yolcusu",
                            "yolcu.koprualti@kordsa.com",
                            "05550000081",
                            passwordEncoder.encode("123456")
                    )));

            User anadoluPassenger = userRepository.findByEmail("yolcu.anadolu@kordsa.com")
                    .orElseGet(() -> userRepository.save(createUser(
                            "Anadolu Test Yolcusu",
                            "yolcu.anadolu@kordsa.com",
                            "05550000082",
                            passwordEncoder.encode("123456")
                    )));

            User bornovaPassenger = userRepository.findByEmail("yolcu.bornova@kordsa.com")
                    .orElseGet(() -> userRepository.save(createUser(
                            "Bornova Test Yolcusu",
                            "yolcu.bornova@kordsa.com",
                            "05550000083",
                            passwordEncoder.encode("123456")
                    )));

            User bayrakliPassenger = userRepository.findByEmail("yolcu.bayrakli@kordsa.com")
                    .orElseGet(() -> userRepository.save(createUser(
                            "Bayrakli Test Yolcusu",
                            "yolcu.bayrakli@kordsa.com",
                            "05550000084",
                            passwordEncoder.encode("123456")
                    )));

            ensureMembership(companyMembershipRepository, driverUser, company, "Operasyon", "Surucu");
            ensureDriver(driverProfileRepository, vehicleProfileRepository, driverUser,
                    "34DRIVER2026", "34ABC123", 3, true, 8, 64);
            ensureDriver(driverProfileRepository, vehicleProfileRepository, route800Driver,
                    "35ESHOT800", "35ESH800", 4, false, 12, 120);
            ensureDriverCommuteLocations(
                    driverProfileRepository,
                    route800Driver,
                    "Menemen Gar",
                    38.6076,
                    27.0703,
                    "Turkcell Merkez",
                    38.449085235596,
                    27.204824447632
            );
            resetTransportScenarioData(
                    userRepository,
                    rideRequestRepository,
                    driverPointTransactionRepository,
                    virtualStopRepository,
                    route800Driver
            );
            ensureActiveSubscription(subscriptionRepository, driverUser, weeklyPlan);
            ensureActiveSubscription(subscriptionRepository, route800Driver, weeklyPlan);
            ensureActiveSubscription(subscriptionRepository, koprualtiPassenger, weeklyPlan);
            ensureActiveSubscription(subscriptionRepository, anadoluPassenger, weeklyPlan);
            ensureActiveSubscription(subscriptionRepository, bornovaPassenger, weeklyPlan);
            ensureActiveSubscription(subscriptionRepository, bayrakliPassenger, weeklyPlan);
            ensureTransportScenarioRoute(
                    routeOfferRepository,
                    rideRequestRepository,
                    tripSessionRepository,
                    virtualStopRepository,
                    route800Driver,
                    bayrakliPassenger
            );
        };
    }

    private static Venue createVenue() {
        Venue venue = new Venue();
        venue.setName("After Office House");
        venue.setAddress("Maslak, Istanbul");
        venue.setContactEmail("hello@afteroffice.house");
        venue.setAcceptsDriverPoints(true);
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
                                      User driverUser,
                                      String licenseNumber,
                                      String plateNumber,
                                      int seatCount,
                                      boolean managedByCompany,
                                      int rewardPointsPerPassenger,
                                      int rewardPointBalance) {
        if (driverProfileRepository.findByUserId(driverUser.getId()).isPresent()) {
            return;
        }

        DriverProfile driverProfile = new DriverProfile();
        driverProfile.setUser(driverUser);
        driverProfile.setLicenseNumber(licenseNumber);
        driverProfile.setCompanyOnly(false);
        driverProfile.setManagedByCompany(managedByCompany);
        driverProfile.setRewardProgramEnabled(true);
        driverProfile.setRewardPointsPerPassenger(rewardPointsPerPassenger);
        driverProfile.setRewardPointBalance(rewardPointBalance);
        driverProfile.setTotalRewardPointsEarned(rewardPointBalance);
        driverProfile.setTotalRewardPointsSpent(0);
        driverProfile.setPointValueInTry(1);
        driverProfile.setStatus(DriverApplicationStatus.APPROVED);
        driverProfile.setApprovalNotes("Seeded approved driver");
        driverProfile.setUpdatedAt(LocalDateTime.now());
        DriverProfile savedProfile = driverProfileRepository.save(driverProfile);

        VehicleProfile vehicleProfile = new VehicleProfile();
        vehicleProfile.setDriverProfile(savedProfile);
        vehicleProfile.setPlateNumber(plateNumber);
        vehicleProfile.setSeatCount(seatCount);
        vehicleProfile.setVehicleType("Sedan");
        vehicleProfile.setBrandModel("Toyota Corolla");
        vehicleProfile.setColor("Beyaz");
        vehicleProfile.setInsurancePolicyNumber("POLICY-2026-001");
        vehicleProfileRepository.save(vehicleProfile);
    }

    private static void ensureDriverCommuteLocations(DriverProfileRepository driverProfileRepository,
                                                     User driverUser,
                                                     String homeAddress,
                                                     double homeLatitude,
                                                     double homeLongitude,
                                                     String workAddress,
                                                     double workLatitude,
                                                     double workLongitude) {
        driverProfileRepository.findByUserId(driverUser.getId()).ifPresent(driverProfile -> {
            boolean changed = false;
            if (driverProfile.getHomeLatitude() == null || driverProfile.getHomeLongitude() == null) {
                driverProfile.setHomeAddress(homeAddress);
                driverProfile.setHomeLatitude(homeLatitude);
                driverProfile.setHomeLongitude(homeLongitude);
                driverProfile.setHomeSnappedLatitude(homeLatitude);
                driverProfile.setHomeSnappedLongitude(homeLongitude);
                changed = true;
            }
            if (driverProfile.getWorkLatitude() == null || driverProfile.getWorkLongitude() == null) {
                driverProfile.setWorkAddress(workAddress);
                driverProfile.setWorkLatitude(workLatitude);
                driverProfile.setWorkLongitude(workLongitude);
                driverProfile.setWorkSnappedLatitude(workLatitude);
                driverProfile.setWorkSnappedLongitude(workLongitude);
                changed = true;
            }
            if (changed) {
                driverProfile.setUpdatedAt(LocalDateTime.now());
                driverProfileRepository.save(driverProfile);
            }
        });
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
        upsertStop(virtualStopRepository, "Ayyildiz", StopType.PUBLIC, 38.4847, 27.1026, 180, null, null);
        upsertStop(virtualStopRepository, "Atasehir Kavsagi", StopType.PUBLIC, 38.4868, 27.0994, 160, null, null);
        upsertStop(virtualStopRepository, "Canakkale Asfalti", StopType.PUBLIC, 38.4841, 27.1128, 160, null, null);
        upsertStop(virtualStopRepository, "Bayrakli Ust Gecit", StopType.PUBLIC, 38.464172, 27.162386, 160, null, null);
        upsertStop(virtualStopRepository, "Naldoken Merkez", StopType.PUBLIC, 38.4766, 27.1768, 180, null, null);
        upsertStop(virtualStopRepository, "Alaybey Iskele", StopType.PUBLIC, 38.4601, 27.1271, 180, null, null);
        upsertStop(virtualStopRepository, "Bornova Metro", StopType.PUBLIC, 38.4667, 27.2145, 180, null, null);
        upsertStop(virtualStopRepository, "Ege Universitesi Hastane", StopType.PUBLIC, 38.4589, 27.2231, 160, null, null);
        upsertStop(virtualStopRepository, "Turkcell Merkez", StopType.PUBLIC, 38.449085235596, 27.204824447632, 180, null, null);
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

    private static void cleanupTransportDemoData(UserRepository userRepository,
                                                 CompanyMembershipRepository companyMembershipRepository,
                                                 DriverProfileRepository driverProfileRepository,
                                                 SubscriptionRepository subscriptionRepository,
                                                 StopSuggestionRepository stopSuggestionRepository,
                                                 RouteOfferRepository routeOfferRepository,
                                                 RideRequestRepository rideRequestRepository,
                                                 TripSessionRepository tripSessionRepository,
                                                 DriverPointTransactionRepository driverPointTransactionRepository,
                                                 VirtualStopRepository virtualStopRepository) {
        Set<Long> demoUserIds = TRANSPORT_DEMO_USER_EMAILS.stream()
                .map(userRepository::findByEmail)
                .flatMap(java.util.Optional::stream)
                .map(User::getId)
                .filter(id -> id != null)
                .collect(Collectors.toSet());

        List<RouteOffer> demoRoutes = routeOfferRepository.findAllByOrderByDepartureTimeAsc().stream()
                .filter(route -> route.getId() != null)
                .filter(route -> route.getDriver() != null && route.getDriver().getId() != null)
                .filter(route -> demoUserIds.contains(route.getDriver().getId())
                        || LEGACY_SEEDED_ROUTE_NOTES.contains(route.getNotes()))
                .collect(Collectors.toList());

        List<RideRequest> demoRideRequests = demoRoutes.stream()
                .flatMap(route -> rideRequestRepository.findAllByRouteOfferId(route.getId()).stream())
                .collect(Collectors.toList());

        demoUserIds.forEach(userId -> rideRequestRepository.findAllByPassengerIdOrderByCreatedAtDesc(userId)
                .forEach(request -> {
                    if (demoRideRequests.stream().noneMatch(existing -> existing.getId().equals(request.getId()))) {
                        demoRideRequests.add(request);
                    }
                }));

        List<Long> rideRequestIds = demoRideRequests.stream()
                .map(RideRequest::getId)
                .filter(id -> id != null)
                .collect(Collectors.toList());

        if (!rideRequestIds.isEmpty()) {
            driverPointTransactionRepository.deleteAllByRideRequestIdIn(rideRequestIds);
            rideRequestRepository.deleteAll(demoRideRequests);
        }

        List<Long> routeIds = demoRoutes.stream()
                .map(RouteOffer::getId)
                .filter(id -> id != null)
                .collect(Collectors.toList());
        if (!routeIds.isEmpty()) {
            tripSessionRepository.deleteAllByRouteOffer_IdIn(routeIds);
            routeOfferRepository.deleteAll(demoRoutes);
        }

        List<VirtualStop> temporaryStops = virtualStopRepository.findAll().stream()
                .filter(VirtualStop::isTemporaryStop)
                .collect(Collectors.toList());
        if (!temporaryStops.isEmpty()) {
            virtualStopRepository.deleteAll(temporaryStops);
        }

        if (!demoUserIds.isEmpty()) {
            List<Long> driverProfileIds = driverProfileRepository.findAllByUser_IdIn(demoUserIds).stream()
                    .map(DriverProfile::getId)
                    .filter(id -> id != null)
                    .collect(Collectors.toList());
            if (!driverProfileIds.isEmpty()) {
                driverPointTransactionRepository.deleteAllByDriverProfile_IdIn(driverProfileIds);
            }
            driverProfileRepository.deleteAll(driverProfileRepository.findAllByUser_IdIn(demoUserIds));
            stopSuggestionRepository.deleteAllByUser_IdIn(demoUserIds);
            subscriptionRepository.deleteAllByUser_IdIn(demoUserIds);
            companyMembershipRepository.deleteAllByUser_IdIn(demoUserIds);
        }
    }

    private static void resetTransportScenarioData(UserRepository userRepository,
                                                   RideRequestRepository rideRequestRepository,
                                                   DriverPointTransactionRepository driverPointTransactionRepository,
                                                   VirtualStopRepository virtualStopRepository,
                                                   User route800Driver) {
        List<RideRequest> scenarioRideRequests = rideRequestRepository
                .findAllByRouteOffer_Driver_IdOrderByCreatedAtDesc(route800Driver.getId())
                .stream()
                .collect(Collectors.toList());

        LEGACY_SCENARIO_PASSENGER_EMAILS.stream()
                .map(userRepository::findByEmail)
                .flatMap(java.util.Optional::stream)
                .forEach(passenger -> rideRequestRepository.findAllByPassengerIdOrderByCreatedAtDesc(passenger.getId())
                        .forEach(request -> {
                            if (scenarioRideRequests.stream().noneMatch(existing -> existing.getId().equals(request.getId()))) {
                                scenarioRideRequests.add(request);
                            }
                        }));

        List<Long> rideRequestIds = scenarioRideRequests.stream()
                .map(RideRequest::getId)
                .filter(id -> id != null)
                .collect(Collectors.toList());

        if (!rideRequestIds.isEmpty()) {
            driverPointTransactionRepository.deleteAllByRideRequestIdIn(rideRequestIds);
            rideRequestRepository.deleteAll(scenarioRideRequests);
        }

        List<VirtualStop> temporaryStops = virtualStopRepository.findAll().stream()
                .filter(VirtualStop::isTemporaryStop)
                .collect(Collectors.toList());
        if (!temporaryStops.isEmpty()) {
            virtualStopRepository.deleteAll(temporaryStops);
        }
    }

    private static void ensureTransportScenarioRoute(RouteOfferRepository routeOfferRepository,
                                                     RideRequestRepository rideRequestRepository,
                                                     TripSessionRepository tripSessionRepository,
                                                     VirtualStopRepository virtualStopRepository,
                                                     User driverUser,
                                                     User bayrakliPassenger) {
        VirtualStop originStop = requireStopByName(virtualStopRepository, "Menemen Gar");
        VirtualStop destinationStop = requireStopByName(virtualStopRepository, "Turkcell Merkez");
        VirtualStop bayrakliStop = requireStopByName(virtualStopRepository, "Bayrakli Ust Gecit");

        RouteOffer routeOffer = routeOfferRepository
                .findFirstByDriver_IdAndContextAndOriginStop_IdAndDestinationStop_IdOrderByDepartureTimeDesc(
                        driverUser.getId(),
                        ContextType.INDIVIDUAL,
                        originStop.getId(),
                        destinationStop.getId()
                )
                .orElseGet(RouteOffer::new);

        routeOffer.setDriver(driverUser);
        routeOffer.setContext(ContextType.INDIVIDUAL);
        routeOffer.setDepartureTime(LocalDateTime.now().plusMinutes(45));
        routeOffer.setOriginStop(originStop);
        routeOffer.setDestinationStop(destinationStop);
        routeOffer.setAvailableSeats(4);
        routeOffer.setCompanyOnly(false);
        routeOffer.setCompany(null);
        routeOffer.setEvent(null);
        routeOffer.setNotes("800 test rotasi Menemen - Cigli - Anadolu - Bornova - Turkcell");
        routeOffer.setRoutePathJson(ROUTE_800_PATH_JSON);
        routeOffer.setRouteDistanceMeters(49_000);
        routeOffer.setRouteDurationSeconds(3_900);
        routeOffer.setRoutingProvider("seed-eshot-800");
        routeOffer.setRoutingComputedAt(LocalDateTime.now());

        RouteOffer savedRouteOffer = routeOfferRepository.save(routeOffer);
        ensureStartedTrip(tripSessionRepository, savedRouteOffer, driverUser);
        ensureBayrakliApprovedRideRequest(
                rideRequestRepository,
                savedRouteOffer,
                bayrakliPassenger,
                bayrakliStop,
                destinationStop
        );
    }

    private static void ensureBayrakliApprovedRideRequest(RideRequestRepository rideRequestRepository,
                                                          RouteOffer routeOffer,
                                                          User passenger,
                                                          VirtualStop bayrakliStop,
                                                          VirtualStop destinationStop) {
        boolean alreadyExists = routeOffer.getId() != null
                && rideRequestRepository.findAllByRouteOfferId(routeOffer.getId()).stream()
                .anyMatch(request -> request.getPassenger().getId().equals(passenger.getId())
                        && request.getStatus() == RideRequestStatus.APPROVED);

        if (alreadyExists) {
            return;
        }

        RideRequest rideRequest = new RideRequest();
        rideRequest.setRouteOffer(routeOffer);
        rideRequest.setPassenger(passenger);
        rideRequest.setContext(routeOffer.getContext());
        rideRequest.setOriginStop(bayrakliStop);
        rideRequest.setDestinationStop(destinationStop);
        rideRequest.setRequestedSeats(1);
        rideRequest.setRequestedPickupLatitude(bayrakliStop.getLatitude());
        rideRequest.setRequestedPickupLongitude(bayrakliStop.getLongitude());
        rideRequest.setRequestedDestinationLatitude(destinationStop.getLatitude());
        rideRequest.setRequestedDestinationLongitude(destinationStop.getLongitude());
        rideRequest.setPickupWalkMeters(0);
        rideRequest.setDestinationWalkMeters(0);
        rideRequest.setPickupRouteOffsetMeters(36_500);
        rideRequest.setDropoffRouteOffsetMeters(49_000);
        rideRequest.setMatchQuality("EXCELLENT");
        rideRequest.setMatchProvider("seed-eshot-800");
        rideRequest.setStatus(RideRequestStatus.APPROVED);
        rideRequest.setCreatedAt(LocalDateTime.now().minusMinutes(2));
        rideRequestRepository.save(rideRequest);
    }

    private static void ensureStartedTrip(TripSessionRepository tripSessionRepository,
                                          RouteOffer routeOffer,
                                          User driverUser) {
        if (routeOffer.getId() != null
                && tripSessionRepository.findFirstByRouteOffer_IdAndStatusOrderByStartedAtDesc(
                routeOffer.getId(),
                TripSessionStatus.STARTED
        ).isPresent()) {
            return;
        }

        TripSession tripSession = new TripSession();
        tripSession.setRouteOffer(routeOffer);
        tripSession.setDriver(driverUser);
        tripSession.setStatus(TripSessionStatus.STARTED);
        tripSession.setStartedAt(LocalDateTime.now().minusMinutes(3));
        tripSessionRepository.save(tripSession);
    }

    private static void ensureActiveSubscription(SubscriptionRepository subscriptionRepository,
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

    private static VirtualStop requireStopByName(VirtualStopRepository virtualStopRepository, String name) {
        return virtualStopRepository.findFirstByName(name)
                .orElseThrow(() -> new IllegalStateException("Seed stop not found: " + name));
    }

}
