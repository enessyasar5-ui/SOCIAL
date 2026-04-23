package com.startup.social;

import com.startup.social.entity.Company;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.DriverApplicationStatus;
import com.startup.social.entity.DriverProfile;
import com.startup.social.entity.Event;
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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SocialApplicationSeedDataTest {

    @Mock
    private CompanyRepository companyRepository;

    @Mock
    private CompanyMembershipRepository companyMembershipRepository;

    @Mock
    private VenueRepository venueRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private DriverProfileRepository driverProfileRepository;

    @Mock
    private VehicleProfileRepository vehicleProfileRepository;

    @Mock
    private VirtualStopRepository virtualStopRepository;

    @Mock
    private RouteOfferRepository routeOfferRepository;

    @Mock
    private RideRequestRepository rideRequestRepository;

    @Mock
    private DriverPointTransactionRepository driverPointTransactionRepository;

    @Mock
    private SubscriptionPlanRepository subscriptionPlanRepository;

    @Mock
    private SubscriptionRepository subscriptionRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Test
    void seedData_keepsDriverAndStopsButDoesNotCreateRouteOffers() throws Exception {
        SocialApplication application = new SocialApplication();

        Company company = new Company();
        company.setId(11L);
        company.setCode("KORDSA");
        company.setName("Kordsa");

        Venue venue = new Venue();
        venue.setId(20L);
        venue.setName("After Office House");

        Event companyEvent = new Event();
        companyEvent.setId(30L);
        companyEvent.setTitle("Kordsa Townhall");
        companyEvent.setContext(ContextType.COMPANY);
        companyEvent.setCompany(company);

        SubscriptionPlan weeklyPlan = new SubscriptionPlan();
        weeklyPlan.setId(40L);
        weeklyPlan.setName("Haftalik Ulasim");

        SubscriptionPlan monthlyPlan = new SubscriptionPlan();
        monthlyPlan.setId(41L);
        monthlyPlan.setName("Aylik Ulasim");

        User demoUser = new User();
        demoUser.setId(50L);
        demoUser.setEmail("demo@kordsa.com");

        User driverUser = new User();
        driverUser.setId(51L);
        driverUser.setEmail("driver@kordsa.com");

        Subscription activeSubscription = new Subscription();
        activeSubscription.setId(60L);

        when(companyRepository.findByCode("KORDSA")).thenReturn(Optional.of(company));
        when(venueRepository.count()).thenReturn(1L);
        when(venueRepository.findAll()).thenReturn(List.of(venue));
        when(subscriptionPlanRepository.findByName("Haftalik Ulasim")).thenReturn(Optional.of(weeklyPlan));
        when(subscriptionPlanRepository.findByName("Aylik Ulasim")).thenReturn(Optional.of(monthlyPlan));
        when(userRepository.findByEmail("demo@kordsa.com")).thenReturn(Optional.of(demoUser));
        when(userRepository.findByEmail("driver@kordsa.com")).thenReturn(Optional.of(driverUser));
        when(companyMembershipRepository.findFirstByUserIdAndActiveTrue(anyLong())).thenReturn(Optional.of(new com.startup.social.entity.CompanyMembership()));
        when(driverProfileRepository.findByUserId(driverUser.getId())).thenReturn(Optional.empty());
        when(driverProfileRepository.save(any(DriverProfile.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(vehicleProfileRepository.save(any(VehicleProfile.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(eventRepository.count()).thenReturn(1L);
        when(eventRepository.findAll()).thenReturn(List.of(companyEvent));
        when(virtualStopRepository.findFirstByName(anyString())).thenReturn(Optional.empty());
        when(virtualStopRepository.save(any(VirtualStop.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(routeOfferRepository.findAllByOrderByDepartureTimeAsc()).thenReturn(List.of());
        when(subscriptionRepository.findFirstByUserIdAndStatusOrderByEndDateDesc(demoUser.getId(), "ACTIVE"))
                .thenReturn(Optional.of(activeSubscription));

        CommandLineRunner runner = application.seedData(
                companyRepository,
                companyMembershipRepository,
                venueRepository,
                eventRepository,
                userRepository,
                driverProfileRepository,
                vehicleProfileRepository,
                virtualStopRepository,
                routeOfferRepository,
                rideRequestRepository,
                driverPointTransactionRepository,
                subscriptionPlanRepository,
                subscriptionRepository,
                passwordEncoder
        );

        runner.run();

        ArgumentCaptor<DriverProfile> driverProfileCaptor = ArgumentCaptor.forClass(DriverProfile.class);
        verify(driverProfileRepository).save(driverProfileCaptor.capture());
        assertEquals(DriverApplicationStatus.APPROVED, driverProfileCaptor.getValue().getStatus());
        assertEquals("34DRIVER2026", driverProfileCaptor.getValue().getLicenseNumber());

        ArgumentCaptor<VehicleProfile> vehicleProfileCaptor = ArgumentCaptor.forClass(VehicleProfile.class);
        verify(vehicleProfileRepository).save(vehicleProfileCaptor.capture());
        assertEquals("34ABC123", vehicleProfileCaptor.getValue().getPlateNumber());
        assertEquals(3, vehicleProfileCaptor.getValue().getSeatCount());

        ArgumentCaptor<VirtualStop> stopCaptor = ArgumentCaptor.forClass(VirtualStop.class);
        verify(virtualStopRepository, atLeastOnce()).save(stopCaptor.capture());
        List<String> seededStopNames = stopCaptor.getAllValues().stream()
                .map(VirtualStop::getName)
                .collect(Collectors.toList());
        assertTrue(seededStopNames.contains("Kadikoy Rihtim"));
        assertTrue(seededStopNames.contains("Kordsa Genel Merkez"));
        assertTrue(seededStopNames.contains("Naldoken Merkez"));

        verify(routeOfferRepository).findAllByOrderByDepartureTimeAsc();
        verifyNoInteractions(rideRequestRepository);
        verifyNoInteractions(driverPointTransactionRepository);
    }
}
