package com.startup.social.controller;

import com.startup.social.dto.RideRequestCreateRequestDTO;
import com.startup.social.dto.RideRequestResponseDTO;
import com.startup.social.dto.RouteOfferRequestDTO;
import com.startup.social.dto.RouteOfferResponseDTO;
import com.startup.social.dto.RoutePreviewRequestDTO;
import com.startup.social.dto.RoutePreviewResponseDTO;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.RideRequestStatus;
import com.startup.social.service.TransportService;
import com.startup.social.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/routes")
public class RouteController {

    private final TransportService transportService;
    private final UserService userService;

    public RouteController(TransportService transportService, UserService userService) {
        this.transportService = transportService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<RouteOfferResponseDTO>> getRoutes(@RequestParam(defaultValue = "INDIVIDUAL") String context,
                                                                 @RequestParam(required = false) Double nearLatitude,
                                                                 @RequestParam(required = false) Double nearLongitude,
                                                                 @RequestParam(required = false) Double radiusKm) {
        ContextType contextType = ContextType.valueOf(context.toUpperCase(Locale.ROOT));
        return ResponseEntity.ok(transportService.listRouteOffers(
                contextType,
                userService.getCurrentUser(),
                nearLatitude,
                nearLongitude,
                radiusKm
        ));
    }

    @PostMapping
    public ResponseEntity<RouteOfferResponseDTO> createRoute(@RequestBody RouteOfferRequestDTO request) {
        return ResponseEntity.ok(transportService.createRouteOffer(userService.getCurrentUser(), request));
    }

    @PostMapping("/preview")
    public ResponseEntity<RoutePreviewResponseDTO> previewRoute(@RequestBody RoutePreviewRequestDTO request) {
        return ResponseEntity.ok(transportService.previewRoute(userService.getCurrentUser(), request));
    }

    @PostMapping("/requests")
    public ResponseEntity<RideRequestResponseDTO> createRideRequest(@RequestBody RideRequestCreateRequestDTO request) {
        return ResponseEntity.ok(transportService.createRideRequest(userService.getCurrentUser(), request));
    }

    @GetMapping("/requests")
    public ResponseEntity<List<RideRequestResponseDTO>> getRelevantRideRequests() {
        return ResponseEntity.ok(transportService.listRelevantRideRequests(userService.getCurrentUser()));
    }

    @PatchMapping("/requests/{id}/status")
    public ResponseEntity<RideRequestResponseDTO> updateRideRequestStatus(@PathVariable Long id,
                                                                          @RequestParam String status) {
        RideRequestStatus nextStatus = RideRequestStatus.valueOf(status.toUpperCase(Locale.ROOT));
        return ResponseEntity.ok(transportService.updateRideRequestStatus(userService.getCurrentUser(), id, nextStatus));
    }
}
