package com.startup.social.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.startup.social.dto.RideRequestCreateRequestDTO;
import com.startup.social.dto.RideRequestResponseDTO;
import com.startup.social.dto.RouteOfferRequestDTO;
import com.startup.social.dto.RouteOfferResponseDTO;
import com.startup.social.dto.RoutePathPointDTO;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.DriverApplicationStatus;
import com.startup.social.entity.DriverProfile;
import com.startup.social.entity.RideRequest;
import com.startup.social.entity.RouteOffer;
import com.startup.social.entity.StopType;
import com.startup.social.entity.Subscription;
import com.startup.social.entity.User;
import com.startup.social.entity.VirtualStop;
import com.startup.social.repository.CompanyMembershipRepository;
import com.startup.social.repository.DriverProfileRepository;
import com.startup.social.repository.EventRepository;
import com.startup.social.repository.RideRequestRepository;
import com.startup.social.repository.RouteOfferRepository;
import com.startup.social.repository.StopSuggestionRepository;
import com.startup.social.repository.SubscriptionRepository;
import com.startup.social.repository.VirtualStopRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertIterableEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TransportServiceRouteCreationTest {

    @Mock
    private VirtualStopRepository virtualStopRepository;

    @Mock
    private StopSuggestionRepository stopSuggestionRepository;

    @Mock
    private RouteOfferRepository routeOfferRepository;

    @Mock
    private RideRequestRepository rideRequestRepository;

    @Mock
    private DriverProfileRepository driverProfileRepository;

    @Mock
    private CompanyMembershipRepository companyMembershipRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private SubscriptionRepository subscriptionRepository;

    @Mock
    private DriverPointService driverPointService;

    @Mock
    private RoutingService routingService;

    @Mock
    private ObjectMapper objectMapper;

    @InjectMocks
    private TransportService transportService;

    @Test
    void createRouteOffer_persistsRoutingMetadataAndReturnsRoutePath() throws Exception {
        User driver = new User();
        driver.setId(21L);
        driver.setFullName("Demo Surucu");

        DriverProfile driverProfile = new DriverProfile();
        driverProfile.setUser(driver);
        driverProfile.setStatus(DriverApplicationStatus.APPROVED);

        VirtualStop originStop = new VirtualStop();
        originStop.setId(1L);
        originStop.setName("Kadikoy Rihtim");
        originStop.setStopType(StopType.PUBLIC);
        originStop.setLatitude(40.9927);
        originStop.setLongitude(29.0277);
        originStop.setActive(true);

        VirtualStop destinationStop = new VirtualStop();
        destinationStop.setId(2L);
        destinationStop.setName("Besiktas Iskele");
        destinationStop.setStopType(StopType.PUBLIC);
        destinationStop.setLatitude(41.0422);
        destinationStop.setLongitude(29.0055);
        destinationStop.setActive(true);

        RouteOfferRequestDTO request = new RouteOfferRequestDTO();
        request.setContext("INDIVIDUAL");
        request.setOriginStopId(originStop.getId());
        request.setDestinationStopId(destinationStop.getId());
        request.setDepartureTime(LocalDateTime.now().plusHours(2));
        request.setAvailableSeats(3);
        request.setCompanyOnly(false);
        request.setNotes("Aksam rotasi");

        List<RoutePathPointDTO> routePath = List.of(
                new RoutePathPointDTO(originStop.getLatitude(), originStop.getLongitude()),
                new RoutePathPointDTO(41.0100, 29.0100),
                new RoutePathPointDTO(destinationStop.getLatitude(), destinationStop.getLongitude())
        );
        RoutingAlternativeResult primaryAlternative = new RoutingAlternativeResult(
                routePath,
                12_400,
                1_560,
                "OSRM",
                "26 dk / 12.4 km"
        );
        RoutingResult routingResult = new RoutingResult(List.of(primaryAlternative), "OSRM");

        when(driverProfileRepository.findByUserId(driver.getId())).thenReturn(Optional.of(driverProfile));
        when(companyMembershipRepository.findFirstByUserIdAndActiveTrue(driver.getId())).thenReturn(Optional.empty());
        when(virtualStopRepository.findById(originStop.getId())).thenReturn(Optional.of(originStop));
        when(virtualStopRepository.findById(destinationStop.getId())).thenReturn(Optional.of(destinationStop));
        when(routingService.buildRoute(originStop, destinationStop)).thenReturn(routingResult);
        when(objectMapper.writeValueAsString(routePath)).thenReturn("[{\"latitude\":40.9927,\"longitude\":29.0277}]");
        when(routeOfferRepository.save(any(RouteOffer.class))).thenAnswer(invocation -> {
            RouteOffer routeOffer = invocation.getArgument(0);
            routeOffer.setId(77L);
            return routeOffer;
        });
        when(objectMapper.readValue(
                eq("[{\"latitude\":40.9927,\"longitude\":29.0277}]"),
                any(TypeReference.class)
        )).thenReturn(routePath);

        RouteOfferResponseDTO response = transportService.createRouteOffer(driver, request);

        ArgumentCaptor<RouteOffer> routeOfferCaptor = ArgumentCaptor.forClass(RouteOffer.class);
        verify(routeOfferRepository).save(routeOfferCaptor.capture());
        RouteOffer savedRouteOffer = routeOfferCaptor.getValue();

        assertEquals(12_400, savedRouteOffer.getRouteDistanceMeters());
        assertEquals(1_560, savedRouteOffer.getRouteDurationSeconds());
        assertEquals("OSRM", savedRouteOffer.getRoutingProvider());
        assertEquals("[{\"latitude\":40.9927,\"longitude\":29.0277}]", savedRouteOffer.getRouteGeometryJson());

        assertEquals(77L, response.getId());
        assertEquals(21L, response.getDriverId());
        assertEquals(12_400, response.getRouteDistanceMeters());
        assertEquals(1_560, response.getRouteDurationSeconds());
        assertEquals("OSRM", response.getRoutingProvider());
        assertIterableEquals(routePath, response.getRoutePath());
    }

    @Test
    void createRideRequest_usesPassengerSelectedStopsAlongRoute() {
        User driver = new User();
        driver.setId(21L);
        driver.setFullName("Demo Surucu");

        User passenger = new User();
        passenger.setId(34L);
        passenger.setFullName("Demo Yolcu");

        VirtualStop routeOrigin = buildStop(1L, "Kadikoy Rihtim", 40.9927, 29.0277, 150);
        VirtualStop selectedOrigin = buildStop(2L, "Ayrilik Cesmesi", 41.0050, 29.0222, 200);
        VirtualStop selectedDestination = buildStop(3L, "Zincirlikuyu", 41.0300, 29.0110, 200);
        VirtualStop routeDestination = buildStop(4L, "Besiktas Iskele", 41.0422, 29.0055, 150);

        RouteOffer routeOffer = new RouteOffer();
        routeOffer.setId(90L);
        routeOffer.setDriver(driver);
        routeOffer.setContext(ContextType.INDIVIDUAL);
        routeOffer.setOriginStop(routeOrigin);
        routeOffer.setDestinationStop(routeDestination);
        routeOffer.setAvailableSeats(3);

        RideRequestCreateRequestDTO request = new RideRequestCreateRequestDTO();
        request.setRouteOfferId(routeOffer.getId());
        request.setOriginStopId(selectedOrigin.getId());
        request.setDestinationStopId(selectedDestination.getId());
        request.setRequestedSeats(1);

        Subscription activeSubscription = new Subscription();
        activeSubscription.setStatus("ACTIVE");
        activeSubscription.setStartDate(LocalDateTime.now().minusDays(1));
        activeSubscription.setEndDate(LocalDateTime.now().plusDays(2));

        when(routeOfferRepository.findById(routeOffer.getId())).thenReturn(Optional.of(routeOffer));
        when(rideRequestRepository.findAllByRouteOfferId(routeOffer.getId())).thenReturn(List.of());
        when(subscriptionRepository.findFirstByUserIdAndStatusOrderByEndDateDesc(passenger.getId(), "ACTIVE"))
                .thenReturn(Optional.of(activeSubscription));
        when(virtualStopRepository.findById(selectedOrigin.getId())).thenReturn(Optional.of(selectedOrigin));
        when(virtualStopRepository.findById(selectedDestination.getId())).thenReturn(Optional.of(selectedDestination));
        when(rideRequestRepository.save(any(RideRequest.class))).thenAnswer(invocation -> {
            RideRequest rideRequest = invocation.getArgument(0);
            rideRequest.setId(501L);
            return rideRequest;
        });

        RideRequestResponseDTO response = transportService.createRideRequest(passenger, request);

        ArgumentCaptor<RideRequest> rideRequestCaptor = ArgumentCaptor.forClass(RideRequest.class);
        verify(rideRequestRepository).save(rideRequestCaptor.capture());
        RideRequest savedRideRequest = rideRequestCaptor.getValue();

        assertSame(selectedOrigin, savedRideRequest.getOriginStop());
        assertSame(selectedDestination, savedRideRequest.getDestinationStop());
        assertEquals(501L, response.getId());
        assertEquals("PENDING", response.getStatus());
        assertEquals("Ayrilik Cesmesi", response.getOriginStopName());
        assertEquals("Zincirlikuyu", response.getDestinationStopName());
        assertEquals(1, response.getRequestedSeats());
    }

    @Test
    void createRideRequest_rejectsSelectedOriginStopThatIsTooFarFromRoute() {
        User driver = new User();
        driver.setId(21L);
        driver.setFullName("Demo Surucu");

        User passenger = new User();
        passenger.setId(34L);
        passenger.setFullName("Demo Yolcu");

        VirtualStop routeOrigin = buildStop(1L, "Kadikoy Rihtim", 40.9927, 29.0277, 150);
        VirtualStop routeDestination = buildStop(4L, "Besiktas Iskele", 41.0422, 29.0055, 150);
        VirtualStop farOrigin = buildStop(5L, "Uzak Durak", 41.1200, 29.1800, 150);

        RouteOffer routeOffer = new RouteOffer();
        routeOffer.setId(91L);
        routeOffer.setDriver(driver);
        routeOffer.setContext(ContextType.INDIVIDUAL);
        routeOffer.setOriginStop(routeOrigin);
        routeOffer.setDestinationStop(routeDestination);
        routeOffer.setAvailableSeats(3);

        RideRequestCreateRequestDTO request = new RideRequestCreateRequestDTO();
        request.setRouteOfferId(routeOffer.getId());
        request.setOriginStopId(farOrigin.getId());
        request.setRequestedSeats(1);

        Subscription activeSubscription = new Subscription();
        activeSubscription.setStatus("ACTIVE");
        activeSubscription.setStartDate(LocalDateTime.now().minusDays(1));
        activeSubscription.setEndDate(LocalDateTime.now().plusDays(2));

        when(routeOfferRepository.findById(routeOffer.getId())).thenReturn(Optional.of(routeOffer));
        when(rideRequestRepository.findAllByRouteOfferId(routeOffer.getId())).thenReturn(List.of());
        when(subscriptionRepository.findFirstByUserIdAndStatusOrderByEndDateDesc(passenger.getId(), "ACTIVE"))
                .thenReturn(Optional.of(activeSubscription));
        when(virtualStopRepository.findById(farOrigin.getId())).thenReturn(Optional.of(farOrigin));

        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> transportService.createRideRequest(passenger, request)
        );

        assertEquals("Selected origin stop is too far from this route", exception.getMessage());
        verify(rideRequestRepository, never()).save(any(RideRequest.class));
    }

    private VirtualStop buildStop(Long id,
                                  String name,
                                  double latitude,
                                  double longitude,
                                  int radiusMeters) {
        VirtualStop stop = new VirtualStop();
        stop.setId(id);
        stop.setName(name);
        stop.setStopType(StopType.PUBLIC);
        stop.setLatitude(latitude);
        stop.setLongitude(longitude);
        stop.setRadiusMeters(radiusMeters);
        stop.setActive(true);
        return stop;
    }
}
