package com.startup.social.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.startup.social.dto.RideRequestCreateRequestDTO;
import com.startup.social.dto.RideRequestResponseDTO;
import com.startup.social.dto.RouteAlternativeDTO;
import com.startup.social.dto.RouteOfferRequestDTO;
import com.startup.social.dto.RouteOfferResponseDTO;
import com.startup.social.dto.RoutePathPointDTO;
import com.startup.social.dto.RoutePreviewRequestDTO;
import com.startup.social.dto.RoutePreviewResponseDTO;
import com.startup.social.dto.StopSuggestionRequestDTO;
import com.startup.social.dto.VirtualStopResponseDTO;
import com.startup.social.entity.CompanyMembership;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.DriverApplicationStatus;
import com.startup.social.entity.DriverProfile;
import com.startup.social.entity.Event;
import com.startup.social.entity.RideRequest;
import com.startup.social.entity.RideRequestStatus;
import com.startup.social.entity.RouteOffer;
import com.startup.social.entity.StopSuggestion;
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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
public class TransportService {

    private static final Logger logger = LoggerFactory.getLogger(TransportService.class);
    private static final TypeReference<List<RoutePathPointDTO>> ROUTE_PATH_TYPE = new TypeReference<>() {
    };
    private static final int DEFAULT_STOP_RADIUS_METERS = 150;

    private final VirtualStopRepository virtualStopRepository;
    private final StopSuggestionRepository stopSuggestionRepository;
    private final RouteOfferRepository routeOfferRepository;
    private final RideRequestRepository rideRequestRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final CompanyMembershipRepository companyMembershipRepository;
    private final EventRepository eventRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final DriverPointService driverPointService;
    private final RoutingService routingService;
    private final ObjectMapper objectMapper;

    public TransportService(VirtualStopRepository virtualStopRepository,
                            StopSuggestionRepository stopSuggestionRepository,
                            RouteOfferRepository routeOfferRepository,
                            RideRequestRepository rideRequestRepository,
                            DriverProfileRepository driverProfileRepository,
                            CompanyMembershipRepository companyMembershipRepository,
                            EventRepository eventRepository,
                            SubscriptionRepository subscriptionRepository,
                            DriverPointService driverPointService,
                            RoutingService routingService,
                            ObjectMapper objectMapper) {
        this.virtualStopRepository = virtualStopRepository;
        this.stopSuggestionRepository = stopSuggestionRepository;
        this.routeOfferRepository = routeOfferRepository;
        this.rideRequestRepository = rideRequestRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.companyMembershipRepository = companyMembershipRepository;
        this.eventRepository = eventRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.driverPointService = driverPointService;
        this.routingService = routingService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<VirtualStopResponseDTO> listStops(ContextType context, User user) {
        Optional<CompanyMembership> membership =
                companyMembershipRepository.findFirstByUserIdAndActiveTrue(user.getId());

        return virtualStopRepository.findAll().stream()
                .filter(VirtualStop::isActive)
                .filter(stop -> {
                    if (context == ContextType.COMPANY) {
                        if (membership.isEmpty()) {
                            return false;
                        }

                        Long companyId = membership.get().getCompany().getId();
                        return (stop.getCompany() != null && stop.getCompany().getId().equals(companyId))
                                || (stop.getEvent() != null
                                && stop.getEvent().getCompany() != null
                                && stop.getEvent().getCompany().getId().equals(companyId));
                    }
                    return stop.getCompany() == null
                            && (stop.getEvent() == null || stop.getEvent().getContext() == ContextType.INDIVIDUAL);
                })
                .map(this::toStopResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public VirtualStopResponseDTO createStopSuggestion(User user, StopSuggestionRequestDTO request) {
        StopSuggestion suggestion = new StopSuggestion();
        suggestion.setUser(user);
        suggestion.setName(request.getName());
        suggestion.setLatitude(request.getLatitude());
        suggestion.setLongitude(request.getLongitude());
        suggestion.setReason(request.getReason());
        suggestion.setStatus("PENDING");
        suggestion.setCreatedAt(LocalDateTime.now());
        stopSuggestionRepository.save(suggestion);

        VirtualStopResponseDTO dto = new VirtualStopResponseDTO();
        dto.setName(suggestion.getName());
        dto.setLatitude(suggestion.getLatitude());
        dto.setLongitude(suggestion.getLongitude());
        dto.setRadiusMeters(150);
        dto.setActive(false);
        dto.setStopType("SUGGESTED");
        return dto;
    }

    @Transactional(readOnly = true)
    public List<RouteOfferResponseDTO> listRouteOffers(ContextType context,
                                                       User user,
                                                       Double nearLatitude,
                                                       Double nearLongitude,
                                                       Double radiusKm) {
        Optional<CompanyMembership> membership =
                companyMembershipRepository.findFirstByUserIdAndActiveTrue(user.getId());

        return routeOfferRepository.findAllByOrderByDepartureTimeAsc().stream()
                .filter(route -> route.getContext() == context)
                .filter(route -> {
                    if (context == ContextType.COMPANY) {
                        return membership.isPresent()
                                && route.getCompany() != null
                                && route.getCompany().getId().equals(membership.get().getCompany().getId());
                    }
                    return !route.isCompanyOnly();
                })
                .map(route -> new RouteWithDistance(route, resolveRouteDistanceKm(route, nearLatitude, nearLongitude)))
                .filter(entry -> radiusKm == null || entry.distanceKm() == null || entry.distanceKm() <= radiusKm)
                .sorted(Comparator
                        .comparing(RouteWithDistance::distanceKm, Comparator.nullsLast(Double::compareTo))
                        .thenComparing(entry -> entry.route().getDepartureTime()))
                .map(RouteWithDistance::route)
                .map(this::toRouteResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public RoutePreviewResponseDTO previewRoute(User user, RoutePreviewRequestDTO request) {
        requireApprovedDriver(user);

        ContextType context = resolveContext(request.getContext());
        Optional<CompanyMembership> membership =
                companyMembershipRepository.findFirstByUserIdAndActiveTrue(user.getId());
        VirtualStop originStop = findStop(request.getOriginStopId(), "origin");
        VirtualStop destinationStop = findStop(request.getDestinationStopId(), "destination");

        validateStopPair(originStop, destinationStop);
        validateStopAccess(context, membership, originStop, "origin");
        validateStopAccess(context, membership, destinationStop, "destination");

        RoutingResult routingResult = routingService.buildRoute(originStop, destinationStop);
        return toRoutePreviewResponse(context, originStop, destinationStop, routingResult, 0);
    }

    @Transactional
    public RouteOfferResponseDTO createRouteOffer(User user, RouteOfferRequestDTO request) {
        requireApprovedDriver(user);

        ContextType context = resolveContext(request.getContext());
        Optional<CompanyMembership> membership =
                companyMembershipRepository.findFirstByUserIdAndActiveTrue(user.getId());

        VirtualStop originStop = findStop(request.getOriginStopId(), "origin");
        VirtualStop destinationStop = findStop(request.getDestinationStopId(), "destination");

        validateStopPair(originStop, destinationStop);
        validateStopAccess(context, membership, originStop, "origin");
        validateStopAccess(context, membership, destinationStop, "destination");
        RoutingResult routingResult = routingService.buildRoute(originStop, destinationStop);

        RouteOffer routeOffer = new RouteOffer();
        routeOffer.setDriver(user);
        routeOffer.setContext(context);
        routeOffer.setDepartureTime(request.getDepartureTime());
        routeOffer.setOriginStop(originStop);
        routeOffer.setDestinationStop(destinationStop);
        routeOffer.setAvailableSeats(request.getAvailableSeats());
        routeOffer.setCompanyOnly(context == ContextType.COMPANY || request.isCompanyOnly());
        routeOffer.setNotes(request.getNotes());
        applyRoutingResult(routeOffer, routingResult, request.getSelectedAlternativeIndex());

        if (context == ContextType.COMPANY) {
            CompanyMembership companyMembership = membership
                    .orElseThrow(() -> new IllegalStateException("Company routes require an active company membership"));
            routeOffer.setCompany(companyMembership.getCompany());
        }

        if (request.getEventId() != null) {
            Event event = eventRepository.findById(request.getEventId())
                    .orElseThrow(() -> new IllegalArgumentException("Event not found with id: " + request.getEventId()));
            routeOffer.setEvent(event);
        }

        return toRouteResponse(routeOfferRepository.save(routeOffer));
    }

    @Transactional
    public RideRequestResponseDTO createRideRequest(User user, RideRequestCreateRequestDTO request) {
        RouteOffer routeOffer = routeOfferRepository.findById(request.getRouteOfferId())
                .orElseThrow(() -> new IllegalArgumentException("Route offer not found with id: " + request.getRouteOfferId()));

        if (routeOffer.getDriver().getId().equals(user.getId())) {
            throw new IllegalStateException("Driver cannot create a ride request for their own route");
        }

        Optional<CompanyMembership> membership = Optional.empty();
        if (routeOffer.getContext() == ContextType.COMPANY) {
            CompanyMembership activeMembership = companyMembershipRepository.findFirstByUserIdAndActiveTrue(user.getId())
                    .orElseThrow(() -> new IllegalStateException("Company rides require an active company membership"));

            if (routeOffer.getCompany() == null
                    || !routeOffer.getCompany().getId().equals(activeMembership.getCompany().getId())) {
                throw new IllegalStateException("This company ride belongs to a different company");
            }
            membership = Optional.of(activeMembership);
        }

        ensureSubscriptionIfRequired(user, routeOffer.getContext());

        boolean hasActiveRequest = rideRequestRepository.findAllByRouteOfferId(routeOffer.getId()).stream()
                .anyMatch(existing -> existing.getPassenger().getId().equals(user.getId())
                        && EnumSet.of(RideRequestStatus.PENDING, RideRequestStatus.APPROVED).contains(existing.getStatus()));
        if (hasActiveRequest) {
            throw new IllegalStateException("You already have an active ride request for this route");
        }

        int reservedSeats = rideRequestRepository.findAllByRouteOfferId(routeOffer.getId()).stream()
                .filter(existing -> EnumSet.of(RideRequestStatus.PENDING, RideRequestStatus.APPROVED).contains(existing.getStatus()))
                .mapToInt(RideRequest::getRequestedSeats)
                .sum();

        if (reservedSeats + request.getRequestedSeats() > routeOffer.getAvailableSeats()) {
            throw new IllegalStateException("Not enough seats left on this route");
        }

        VirtualStop selectedOriginStop = resolveRideRequestStop(
                request.getOriginStopId(),
                routeOffer.getOriginStop(),
                "origin"
        );
        VirtualStop selectedDestinationStop = resolveRideRequestStop(
                request.getDestinationStopId(),
                routeOffer.getDestinationStop(),
                "destination"
        );
        validateRideRequestStops(routeOffer, membership, selectedOriginStop, selectedDestinationStop);

        RideRequest rideRequest = new RideRequest();
        rideRequest.setRouteOffer(routeOffer);
        rideRequest.setPassenger(user);
        rideRequest.setContext(routeOffer.getContext());
        rideRequest.setOriginStop(selectedOriginStop);
        rideRequest.setDestinationStop(selectedDestinationStop);
        rideRequest.setRequestedSeats(request.getRequestedSeats());
        rideRequest.setStatus(RideRequestStatus.PENDING);
        rideRequest.setEvent(routeOffer.getEvent());
        rideRequest.setCompany(routeOffer.getCompany());
        rideRequest.setCreatedAt(LocalDateTime.now());
        return toRideRequestResponse(rideRequestRepository.save(rideRequest));
    }

    @Transactional(readOnly = true)
    public List<RideRequestResponseDTO> listRelevantRideRequests(User user) {
        boolean approvedDriver = driverProfileRepository.findByUserId(user.getId())
                .map(driverProfile -> driverProfile.getStatus() == DriverApplicationStatus.APPROVED)
                .orElse(false);

        List<RideRequest> rideRequests = approvedDriver
                ? rideRequestRepository.findAllByRouteOffer_Driver_IdOrderByCreatedAtDesc(user.getId())
                : rideRequestRepository.findAllByPassengerIdOrderByCreatedAtDesc(user.getId());

        return rideRequests.stream()
                .map(this::toRideRequestResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public RideRequestResponseDTO updateRideRequestStatus(User user, Long rideRequestId, RideRequestStatus nextStatus) {
        RideRequest rideRequest = rideRequestRepository.findById(rideRequestId)
                .orElseThrow(() -> new IllegalArgumentException("Ride request not found with id: " + rideRequestId));

        boolean isDriver = rideRequest.getRouteOffer().getDriver().getId().equals(user.getId());
        boolean isPassenger = rideRequest.getPassenger().getId().equals(user.getId());

        switch (nextStatus) {
            case APPROVED -> {
                if (!isDriver) {
                    throw new IllegalStateException("Only the route driver can approve ride requests");
                }
                ensureCurrentStatus(rideRequest, RideRequestStatus.PENDING, "Only pending ride requests can be approved");
            }
            case COMPLETED -> {
                if (!isDriver) {
                    throw new IllegalStateException("Only the route driver can complete ride requests");
                }
                ensureCurrentStatus(rideRequest, RideRequestStatus.APPROVED, "Only approved ride requests can be completed");
            }
            case REJECTED -> {
                if (!isDriver) {
                    throw new IllegalStateException("Only the route driver can reject ride requests");
                }
                ensureCurrentStatus(rideRequest, RideRequestStatus.PENDING, "Only pending ride requests can be rejected");
            }
            case CANCELLED -> {
                if (!isPassenger && !isDriver) {
                    throw new IllegalStateException("Only the passenger or the driver can cancel this ride request");
                }
                if (rideRequest.getStatus() == RideRequestStatus.COMPLETED) {
                    throw new IllegalStateException("Completed ride requests cannot be cancelled");
                }
            }
            default -> throw new IllegalArgumentException("Unsupported ride request status: " + nextStatus);
        }

        rideRequest.setStatus(nextStatus);
        RideRequest savedRideRequest = rideRequestRepository.save(rideRequest);

        int awardedPoints = 0;
        if (nextStatus == RideRequestStatus.COMPLETED) {
            awardedPoints = driverPointService.awardPointsForCompletedRide(savedRideRequest);
        }

        RideRequestResponseDTO response = toRideRequestResponse(savedRideRequest);
        response.setDriverRewardPointsAwarded(awardedPoints);

        DriverProfile driverProfile = driverProfileRepository.findByUserId(savedRideRequest.getRouteOffer().getDriver().getId())
                .orElse(null);
        if (driverProfile != null) {
            response.setDriverRewardPointBalance(driverProfile.getRewardPointBalance());
        }
        return response;
    }

    private void ensureSubscriptionIfRequired(User user, ContextType context) {
        if (context == ContextType.COMPANY) {
            return;
        }

        Subscription activeSubscription = subscriptionRepository
                .findFirstByUserIdAndStatusOrderByEndDateDesc(user.getId(), "ACTIVE")
                .filter(subscription -> subscription.getEndDate().isAfter(LocalDateTime.now()))
                .orElseThrow(() -> new IllegalStateException("Active subscription is required for individual ride requests"));

        if (!"ACTIVE".equals(activeSubscription.getStatus())) {
            throw new IllegalStateException("Active subscription is required for individual ride requests");
        }
    }

    private void ensureCurrentStatus(RideRequest rideRequest,
                                     RideRequestStatus expectedStatus,
                                     String message) {
        if (rideRequest.getStatus() != expectedStatus) {
            throw new IllegalStateException(message);
        }
    }

    private DriverProfile requireApprovedDriver(User user) {
        DriverProfile driverProfile = driverProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new IllegalStateException("Approved driver profile is required to create a route"));

        if (driverProfile.getStatus() != DriverApplicationStatus.APPROVED) {
            throw new IllegalStateException("Driver profile must be approved before publishing a route");
        }
        return driverProfile;
    }

    private ContextType resolveContext(String rawContext) {
        if (rawContext == null || rawContext.isBlank()) {
            throw new IllegalArgumentException("Route context is required");
        }
        return ContextType.valueOf(rawContext.toUpperCase(Locale.ROOT));
    }

    private VirtualStop findStop(Long stopId, String label) {
        if (stopId == null) {
            throw new IllegalArgumentException("Selected " + label + " stop is required");
        }
        return virtualStopRepository.findById(stopId)
                .orElseThrow(() -> new IllegalArgumentException(capitalize(label) + " stop not found"));
    }

    private void validateStopPair(VirtualStop originStop, VirtualStop destinationStop) {
        if (originStop.getId() != null && originStop.getId().equals(destinationStop.getId())) {
            throw new IllegalStateException("Origin and destination stops must be different");
        }
    }

    private void validateStopAccess(ContextType context,
                                    Optional<CompanyMembership> membership,
                                    VirtualStop stop,
                                    String label) {
        if (context == ContextType.COMPANY) {
            if (membership.isEmpty()) {
                throw new IllegalStateException("Company routes require an active company membership");
            }

            Long companyId = membership.get().getCompany().getId();
            boolean allowed = (stop.getCompany() != null && stop.getCompany().getId().equals(companyId))
                    || (stop.getEvent() != null
                    && stop.getEvent().getCompany() != null
                    && stop.getEvent().getCompany().getId().equals(companyId));

            if (!allowed) {
                throw new IllegalStateException("Selected " + label + " stop is outside your company network");
            }
            return;
        }

        boolean allowed = stop.getCompany() == null
                && (stop.getEvent() == null || stop.getEvent().getContext() == ContextType.INDIVIDUAL);
        if (!allowed) {
            throw new IllegalStateException("Selected " + label + " stop is not available in individual mode");
        }
    }

    private VirtualStop resolveRideRequestStop(Long requestedStopId,
                                               VirtualStop defaultStop,
                                               String label) {
        if (requestedStopId == null) {
            return defaultStop;
        }
        return findStop(requestedStopId, label);
    }

    private void validateRideRequestStops(RouteOffer routeOffer,
                                          Optional<CompanyMembership> membership,
                                          VirtualStop originStop,
                                          VirtualStop destinationStop) {
        validateStopPair(originStop, destinationStop);
        validateStopAccess(routeOffer.getContext(), membership, originStop, "origin");
        validateStopAccess(routeOffer.getContext(), membership, destinationStop, "destination");

        List<RoutePathPointDTO> routePath = readRoutePath(routeOffer);
        PathMatch originMatch = validateStopNearRoutePath(originStop, routePath, "origin");
        PathMatch destinationMatch = validateStopNearRoutePath(destinationStop, routePath, "destination");

        if (originMatch.progress() > destinationMatch.progress()) {
            throw new IllegalStateException("Selected destination stop comes before the selected origin on this route");
        }
    }

    private void applyRoutingResult(RouteOffer routeOffer,
                                    RoutingResult routingResult,
                                    Integer selectedAlternativeIndex) {
        RoutingAlternativeResult selectedAlternative = routingResult.resolveAlternative(selectedAlternativeIndex);
        routeOffer.setRouteDistanceMeters(selectedAlternative.routeDistanceMeters());
        routeOffer.setRouteDurationSeconds(selectedAlternative.routeDurationSeconds());
        routeOffer.setRoutingProvider(selectedAlternative.routingProvider());
        routeOffer.setRouteGeometryJson(writeRoutePath(selectedAlternative.routePath()));
    }

    private String writeRoutePath(List<RoutePathPointDTO> routePath) {
        try {
            return objectMapper.writeValueAsString(routePath);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to persist route geometry", exception);
        }
    }

    private List<RoutePathPointDTO> readRoutePath(RouteOffer routeOffer) {
        if (routeOffer.getRouteGeometryJson() == null || routeOffer.getRouteGeometryJson().isBlank()) {
            return fallbackRoutePath(routeOffer.getOriginStop(), routeOffer.getDestinationStop());
        }

        try {
            return objectMapper.readValue(routeOffer.getRouteGeometryJson(), ROUTE_PATH_TYPE);
        } catch (Exception exception) {
            logger.warn("Falling back to origin-destination line for route {}: {}", routeOffer.getId(), exception.getMessage());
            return fallbackRoutePath(routeOffer.getOriginStop(), routeOffer.getDestinationStop());
        }
    }

    private List<RoutePathPointDTO> fallbackRoutePath(VirtualStop originStop, VirtualStop destinationStop) {
        return List.of(
                new RoutePathPointDTO(originStop.getLatitude(), originStop.getLongitude()),
                new RoutePathPointDTO(destinationStop.getLatitude(), destinationStop.getLongitude())
        );
    }

    private Double resolveRouteDistanceKm(RouteOffer routeOffer,
                                          Double nearLatitude,
                                          Double nearLongitude) {
        if (nearLatitude == null || nearLongitude == null) {
            return null;
        }

        return distanceToPathKm(nearLatitude, nearLongitude, readRoutePath(routeOffer));
    }

    private VirtualStopResponseDTO toStopResponse(VirtualStop stop) {
        VirtualStopResponseDTO dto = new VirtualStopResponseDTO();
        dto.setId(stop.getId());
        dto.setName(stop.getName());
        dto.setStopType(stop.getStopType().name());
        dto.setLatitude(stop.getLatitude());
        dto.setLongitude(stop.getLongitude());
        dto.setRadiusMeters(stop.getRadiusMeters());
        dto.setActive(stop.isActive());
        if (stop.getCompany() != null) {
            dto.setCompanyId(stop.getCompany().getId());
            dto.setCompanyName(stop.getCompany().getName());
        }
        if (stop.getEvent() != null) {
            dto.setEventId(stop.getEvent().getId());
            dto.setEventTitle(stop.getEvent().getTitle());
        }
        return dto;
    }

    private RouteOfferResponseDTO toRouteResponse(RouteOffer routeOffer) {
        RouteOfferResponseDTO dto = new RouteOfferResponseDTO();
        dto.setId(routeOffer.getId());
        dto.setDriverId(routeOffer.getDriver().getId());
        dto.setContext(routeOffer.getContext().name());
        dto.setDriverName(routeOffer.getDriver().getFullName());
        dto.setCompanyName(routeOffer.getCompany() != null ? routeOffer.getCompany().getName() : null);
        dto.setOriginStopId(routeOffer.getOriginStop().getId());
        dto.setOriginStopName(routeOffer.getOriginStop().getName());
        dto.setOriginLatitude(routeOffer.getOriginStop().getLatitude());
        dto.setOriginLongitude(routeOffer.getOriginStop().getLongitude());
        dto.setDestinationStopId(routeOffer.getDestinationStop().getId());
        dto.setDestinationStopName(routeOffer.getDestinationStop().getName());
        dto.setDestinationLatitude(routeOffer.getDestinationStop().getLatitude());
        dto.setDestinationLongitude(routeOffer.getDestinationStop().getLongitude());
        dto.setDepartureTime(routeOffer.getDepartureTime());
        dto.setAvailableSeats(routeOffer.getAvailableSeats());
        dto.setCompanyOnly(routeOffer.isCompanyOnly());
        dto.setRouteDistanceMeters(routeOffer.getRouteDistanceMeters());
        dto.setRouteDurationSeconds(routeOffer.getRouteDurationSeconds());
        dto.setRoutingProvider(routeOffer.getRoutingProvider());
        dto.setRoutePath(readRoutePath(routeOffer));
        dto.setNotes(routeOffer.getNotes());
        return dto;
    }

    private RoutePreviewResponseDTO toRoutePreviewResponse(ContextType context,
                                                           VirtualStop originStop,
                                                           VirtualStop destinationStop,
                                                           RoutingResult routingResult,
                                                           Integer selectedAlternativeIndex) {
        int safeAlternativeIndex = selectedAlternativeIndex == null ? 0 : Math.max(0, Math.min(
                selectedAlternativeIndex,
                routingResult.alternatives().size() - 1
        ));
        RoutingAlternativeResult selectedAlternative = routingResult.resolveAlternative(safeAlternativeIndex);

        RoutePreviewResponseDTO dto = new RoutePreviewResponseDTO();
        dto.setContext(context.name());
        dto.setOriginStopId(originStop.getId());
        dto.setOriginStopName(originStop.getName());
        dto.setOriginLatitude(originStop.getLatitude());
        dto.setOriginLongitude(originStop.getLongitude());
        dto.setDestinationStopId(destinationStop.getId());
        dto.setDestinationStopName(destinationStop.getName());
        dto.setDestinationLatitude(destinationStop.getLatitude());
        dto.setDestinationLongitude(destinationStop.getLongitude());
        dto.setRouteDistanceMeters(selectedAlternative.routeDistanceMeters());
        dto.setRouteDurationSeconds(selectedAlternative.routeDurationSeconds());
        dto.setRoutingProvider(selectedAlternative.routingProvider());
        dto.setRoutePath(selectedAlternative.routePath());
        dto.setSelectedAlternativeIndex(safeAlternativeIndex);
        dto.setAlternatives(IntStream.range(0, routingResult.alternatives().size())
                .mapToObj(index -> toRouteAlternativeDto(index, routingResult.alternatives().get(index)))
                .collect(Collectors.toList()));
        return dto;
    }

    private RideRequestResponseDTO toRideRequestResponse(RideRequest rideRequest) {
        RouteOffer routeOffer = rideRequest.getRouteOffer();
        RideRequestResponseDTO dto = new RideRequestResponseDTO();
        dto.setId(rideRequest.getId());
        dto.setRouteOfferId(routeOffer.getId());
        dto.setRouteContext(routeOffer.getContext().name());
        dto.setRouteDepartureTime(routeOffer.getDepartureTime());
        dto.setCompanyName(routeOffer.getCompany() != null ? routeOffer.getCompany().getName() : null);
        dto.setDriverId(routeOffer.getDriver().getId());
        dto.setPassengerId(rideRequest.getPassenger().getId());
        dto.setPassengerName(rideRequest.getPassenger().getFullName());
        dto.setStatus(rideRequest.getStatus().name());
        dto.setDriverName(routeOffer.getDriver().getFullName());
        dto.setOriginStopId(rideRequest.getOriginStop().getId());
        dto.setOriginStopName(rideRequest.getOriginStop().getName());
        dto.setOriginLatitude(rideRequest.getOriginStop().getLatitude());
        dto.setOriginLongitude(rideRequest.getOriginStop().getLongitude());
        dto.setDestinationStopId(rideRequest.getDestinationStop().getId());
        dto.setDestinationStopName(rideRequest.getDestinationStop().getName());
        dto.setDestinationLatitude(rideRequest.getDestinationStop().getLatitude());
        dto.setDestinationLongitude(rideRequest.getDestinationStop().getLongitude());
        dto.setRouteOriginStopId(routeOffer.getOriginStop().getId());
        dto.setRouteOriginStopName(routeOffer.getOriginStop().getName());
        dto.setRouteOriginLatitude(routeOffer.getOriginStop().getLatitude());
        dto.setRouteOriginLongitude(routeOffer.getOriginStop().getLongitude());
        dto.setRouteDestinationStopId(routeOffer.getDestinationStop().getId());
        dto.setRouteDestinationStopName(routeOffer.getDestinationStop().getName());
        dto.setRouteDestinationLatitude(routeOffer.getDestinationStop().getLatitude());
        dto.setRouteDestinationLongitude(routeOffer.getDestinationStop().getLongitude());
        dto.setRequestedSeats(rideRequest.getRequestedSeats());
        dto.setCreatedAt(rideRequest.getCreatedAt());
        return dto;
    }

    private String capitalize(String value) {
        if (value == null || value.isBlank()) {
            return value;
        }
        return value.substring(0, 1).toUpperCase(Locale.ROOT) + value.substring(1);
    }

    private RouteAlternativeDTO toRouteAlternativeDto(int index, RoutingAlternativeResult alternative) {
        RouteAlternativeDTO dto = new RouteAlternativeDTO();
        dto.setIndex(index);
        dto.setRouteDistanceMeters(alternative.routeDistanceMeters());
        dto.setRouteDurationSeconds(alternative.routeDurationSeconds());
        dto.setRoutingProvider(alternative.routingProvider());
        dto.setLabel(alternative.label());
        dto.setRoutePath(alternative.routePath());
        return dto;
    }

    private PathMatch validateStopNearRoutePath(VirtualStop stop,
                                                List<RoutePathPointDTO> routePath,
                                                String label) {
        PathMatch match = locatePathMatch(stop.getLatitude(), stop.getLongitude(), routePath);
        double allowedDistanceKm = Math.max(
                stop.getRadiusMeters() != null ? stop.getRadiusMeters() : DEFAULT_STOP_RADIUS_METERS,
                DEFAULT_STOP_RADIUS_METERS
        ) / 1000d;

        if (match.distanceKm() > allowedDistanceKm) {
            throw new IllegalStateException("Selected " + label + " stop is too far from this route");
        }

        return match;
    }

    private PathMatch locatePathMatch(double latitude,
                                      double longitude,
                                      List<RoutePathPointDTO> path) {
        if (path == null || path.isEmpty()) {
            return new PathMatch(Double.POSITIVE_INFINITY, Double.POSITIVE_INFINITY);
        }

        if (path.size() == 1) {
            return new PathMatch(
                    kmDistance(latitude, longitude, path.getFirst().getLatitude(), path.getFirst().getLongitude()),
                    0d
            );
        }

        double bestDistanceKm = Double.POSITIVE_INFINITY;
        double bestProgress = Double.POSITIVE_INFINITY;
        double traversedKm = 0d;

        for (int index = 0; index < path.size() - 1; index += 1) {
            RoutePathPointDTO start = path.get(index);
            RoutePathPointDTO end = path.get(index + 1);
            SegmentProjection projection = projectPointOntoSegment(latitude, longitude, start, end);
            double segmentLengthKm = kmDistance(
                    start.getLatitude(),
                    start.getLongitude(),
                    end.getLatitude(),
                    end.getLongitude()
            );
            double progress = traversedKm + (segmentLengthKm * projection.ratio());

            if (projection.distanceKm() < bestDistanceKm) {
                bestDistanceKm = projection.distanceKm();
                bestProgress = progress;
            }

            traversedKm += segmentLengthKm;
        }

        return new PathMatch(bestDistanceKm, bestProgress);
    }

    private double distanceToPathKm(double latitude, double longitude, List<RoutePathPointDTO> path) {
        if (path == null || path.isEmpty()) {
            return Double.POSITIVE_INFINITY;
        }

        if (path.size() == 1) {
            return kmDistance(latitude, longitude, path.getFirst().getLatitude(), path.getFirst().getLongitude());
        }

        double minDistance = Double.POSITIVE_INFINITY;
        for (int index = 0; index < path.size() - 1; index += 1) {
            RoutePathPointDTO start = path.get(index);
            RoutePathPointDTO end = path.get(index + 1);
            minDistance = Math.min(minDistance, pointToSegmentDistanceKm(latitude, longitude, start, end));
        }
        return minDistance;
    }

    private double pointToSegmentDistanceKm(double latitude,
                                            double longitude,
                                            RoutePathPointDTO start,
                                            RoutePathPointDTO end) {
        return projectPointOntoSegment(latitude, longitude, start, end).distanceKm();
    }

    private SegmentProjection projectPointOntoSegment(double latitude,
                                                      double longitude,
                                                      RoutePathPointDTO start,
                                                      RoutePathPointDTO end) {
        double latScale = 111d;
        double lngScale = 111d * Math.cos(Math.toRadians((latitude + start.getLatitude() + end.getLatitude()) / 3d));
        double px = longitude * lngScale;
        double py = latitude * latScale;
        double sx = start.getLongitude() * lngScale;
        double sy = start.getLatitude() * latScale;
        double ex = end.getLongitude() * lngScale;
        double ey = end.getLatitude() * latScale;
        double segmentLengthSquared = ((ex - sx) * (ex - sx)) + ((ey - sy) * (ey - sy));

        if (segmentLengthSquared == 0d) {
            return new SegmentProjection(Math.hypot(px - sx, py - sy), 0d);
        }

        double ratio = Math.max(0d, Math.min(1d, (((px - sx) * (ex - sx)) + ((py - sy) * (ey - sy))) / segmentLengthSquared));
        double closestX = sx + ((ex - sx) * ratio);
        double closestY = sy + ((ey - sy) * ratio);
        return new SegmentProjection(Math.hypot(px - closestX, py - closestY), ratio);
    }

    private double kmDistance(double latitudeA, double longitudeA, double latitudeB, double longitudeB) {
        double latKm = (latitudeA - latitudeB) * 111d;
        double lngKm = (longitudeA - longitudeB) * (111d * Math.cos(Math.toRadians((latitudeA + latitudeB) / 2d)));
        return Math.hypot(latKm, lngKm);
    }

    private record PathMatch(double distanceKm, double progress) {
    }

    private record SegmentProjection(double distanceKm, double ratio) {
    }

    private record RouteWithDistance(RouteOffer route, Double distanceKm) {
    }
}
