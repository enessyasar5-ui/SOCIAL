package com.startup.social.controller;

import com.startup.social.exception.EnumParam;

import jakarta.validation.Valid;

import com.startup.social.dto.RideRequestCreateRequestDTO;
import com.startup.social.dto.RideRequestResponseDTO;
import com.startup.social.dto.RouteCandidateRequestDTO;
import com.startup.social.dto.RouteCandidateResponseDTO;
import com.startup.social.dto.RouteMatchRequestDTO;
import com.startup.social.dto.RouteMatchResponseDTO;
import com.startup.social.dto.RouteOfferRequestDTO;
import com.startup.social.dto.RouteOfferResponseDTO;
import com.startup.social.dto.RoutePreviewRequestDTO;
import com.startup.social.dto.RoutePreviewResponseDTO;
import com.startup.social.dto.TripSessionResponseDTO;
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
                                                                 @RequestParam(defaultValue = "false") boolean activeOnly) {
        ContextType contextType = EnumParam.parse(ContextType.class, context, "context");
        return ResponseEntity.ok(transportService.listRouteOffers(
                contextType,
                userService.getCurrentUser(),
                activeOnly
        ));
    }

    @GetMapping("/mine")
    public ResponseEntity<List<RouteOfferResponseDTO>> getMyRoutes() {
        return ResponseEntity.ok(transportService.listMyRouteOffers(userService.getCurrentUser()));
    }

    @PostMapping
    public ResponseEntity<RouteOfferResponseDTO> createRoute(@RequestBody @Valid RouteOfferRequestDTO request) {
        return ResponseEntity.ok(transportService.createRouteOffer(userService.getCurrentUser(), request));
    }

    @PostMapping("/{id}/start")
    public ResponseEntity<TripSessionResponseDTO> startRouteTrip(@PathVariable Long id) {
        return ResponseEntity.ok(transportService.startTrip(userService.getCurrentUser(), id));
    }

    @PatchMapping("/{id}/seats")
    public ResponseEntity<RouteOfferResponseDTO> updateRouteSeats(@PathVariable Long id,
                                                                  @RequestParam int availableSeats) {
        return ResponseEntity.ok(transportService.updateRouteSeats(userService.getCurrentUser(), id, availableSeats));
    }

    @PatchMapping("/{id}/end")
    public ResponseEntity<TripSessionResponseDTO> endRouteTrip(@PathVariable Long id) {
        return ResponseEntity.ok(transportService.endTrip(userService.getCurrentUser(), id));
    }

    @PostMapping("/preview")
    public ResponseEntity<RoutePreviewResponseDTO> previewRoute(@RequestBody @Valid RoutePreviewRequestDTO request) {
        return ResponseEntity.ok(transportService.previewRoute(userService.getCurrentUser(), request));
    }

    @PostMapping("/candidates")
    public ResponseEntity<List<RouteCandidateResponseDTO>> getRouteCandidates(@RequestBody @Valid RouteCandidateRequestDTO request) {
        return ResponseEntity.ok(transportService.listRouteCandidates(userService.getCurrentUser(), request));
    }

    @PostMapping("/matches")
    public ResponseEntity<List<RouteMatchResponseDTO>> matchRoutes(@RequestBody @Valid RouteMatchRequestDTO request) {
        return ResponseEntity.ok(transportService.listRouteMatches(userService.getCurrentUser(), request));
    }

    @PostMapping("/requests")
    public ResponseEntity<RideRequestResponseDTO> createRideRequest(@RequestBody @Valid RideRequestCreateRequestDTO request) {
        return ResponseEntity.ok(transportService.createRideRequest(userService.getCurrentUser(), request));
    }

    @GetMapping("/requests")
    public ResponseEntity<List<RideRequestResponseDTO>> getRelevantRideRequests() {
        return ResponseEntity.ok(transportService.listRelevantRideRequests(userService.getCurrentUser()));
    }

    /** Yolcu "bindim" onayi — sürücü puani bu onaya bağlı. */
    @PostMapping("/requests/{id}/boarding")
    public ResponseEntity<RideRequestResponseDTO> confirmBoarding(@PathVariable Long id) {
        return ResponseEntity.ok(transportService.confirmBoarding(userService.getCurrentUser(), id));
    }

    /** Sürücü durakta beklemeye başladı (sunucu saati tutulur). */
    @PostMapping("/requests/{id}/wait")
    public ResponseEntity<RideRequestResponseDTO> startWaiting(@PathVariable Long id) {
        return ResponseEntity.ok(transportService.startWaiting(userService.getCurrentUser(), id));
    }

    /** Sürücü: yolcu gelmedi (beklemeye başladıktan en az 3 dk sonra). */
    @PostMapping("/requests/{id}/no-show")
    public ResponseEntity<RideRequestResponseDTO> markNoShow(@PathVariable Long id) {
        return ResponseEntity.ok(transportService.markNoShow(userService.getCurrentUser(), id));
    }

    /** Sürücü yolcunun PIN'ini girer: {"pin":"1234"} */
    @PostMapping("/requests/{id}/boarding-pin")
    public ResponseEntity<RideRequestResponseDTO> confirmBoardingWithPin(@PathVariable Long id,
                                                                         @RequestBody java.util.Map<String, String> body) {
        return ResponseEntity.ok(transportService.confirmBoardingWithPin(userService.getCurrentUser(), id, body.get("pin")));
    }

    @PatchMapping("/requests/{id}/status")
    public ResponseEntity<RideRequestResponseDTO> updateRideRequestStatus(@PathVariable Long id,
                                                                          @RequestParam String status) {
        RideRequestStatus nextStatus = EnumParam.parse(RideRequestStatus.class, status, "status");
        return ResponseEntity.ok(transportService.updateRideRequestStatus(userService.getCurrentUser(), id, nextStatus));
    }
}
