package com.startup.social.feature.safety;

import com.startup.social.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Özellik: trip-safety. /api/public/** kimliksizdir (SecurityConfig); token tahmin edilemez ve sürelidir. */
@RestController
public class SafetyController {

    private final SafetyService safetyService;
    private final UserService userService;

    public SafetyController(SafetyService safetyService, UserService userService) {
        this.safetyService = safetyService;
        this.userService = userService;
    }

    @PostMapping("/api/safety/share-links")
    public ResponseEntity<SafetyService.ShareLinkView> createShareLink(@RequestBody Map<String, Long> body) {
        return ResponseEntity.ok(safetyService.createShareLink(userService.getCurrentUser(), body.get("rideRequestId")));
    }

    @GetMapping("/api/public/trip-share/{token}")
    public ResponseEntity<SafetyService.PublicTripView> publicView(@PathVariable String token) {
        return ResponseEntity.ok(safetyService.publicView(token));
    }

    @PostMapping("/api/safety/emergency")
    public ResponseEntity<SafetyService.EmergencyResult> emergency(@RequestBody Map<String, Object> body) {
        Long rideRequestId = body.get("rideRequestId") instanceof Number number ? number.longValue() : null;
        Double latitude = body.get("latitude") instanceof Number number ? number.doubleValue() : null;
        Double longitude = body.get("longitude") instanceof Number number ? number.doubleValue() : null;
        return ResponseEntity.ok(safetyService.emergency(userService.getCurrentUser(), rideRequestId, latitude, longitude));
    }

    @GetMapping("/api/safety/emergency-contact")
    public ResponseEntity<SafetyService.EmergencyContact> emergencyContact() {
        return ResponseEntity.ok(safetyService.emergencyContact(userService.getCurrentUser()));
    }

    @PutMapping("/api/safety/emergency-contact")
    public ResponseEntity<SafetyService.EmergencyContact> updateEmergencyContact(@RequestBody SafetyService.EmergencyContact contact) {
        return ResponseEntity.ok(safetyService.updateEmergencyContact(userService.getCurrentUser(), contact));
    }
}
