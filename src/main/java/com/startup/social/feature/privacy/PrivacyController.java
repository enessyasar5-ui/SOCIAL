package com.startup.social.feature.privacy;

import com.startup.social.service.UserService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Özellik: privacy (KVKK). */
@RestController
@RequestMapping("/api/privacy")
public class PrivacyController {

    private final PrivacyService privacyService;
    private final UserService userService;

    public PrivacyController(PrivacyService privacyService, UserService userService) {
        this.privacyService = privacyService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> status() {
        return ResponseEntity.ok(privacyService.status(userService.getCurrentUser()));
    }

    /** Mevcut kullanıcı güncel koşulları kabul eder: {"location": true|false} */
    @PostMapping("/accept-terms")
    public ResponseEntity<Map<String, Object>> acceptTerms(@RequestBody Map<String, Boolean> body) {
        var user = userService.getCurrentUser();
        privacyService.recordConsent(user, Boolean.TRUE.equals(body.get("location")));
        return ResponseEntity.ok(privacyService.status(user));
    }

    @PutMapping("/location-consent")
    public ResponseEntity<Map<String, Object>> locationConsent(@RequestBody Map<String, Boolean> body) {
        return ResponseEntity.ok(privacyService.updateLocationConsent(userService.getCurrentUser(), Boolean.TRUE.equals(body.get("consent"))));
    }

    @GetMapping("/export")
    public ResponseEntity<Map<String, Object>> export() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"atla-verilerim.json\"")
                .body(privacyService.export(userService.getCurrentUser()));
    }

    @PostMapping("/deletion")
    public ResponseEntity<Map<String, Object>> requestDeletion() {
        return ResponseEntity.ok(privacyService.requestDeletion(userService.getCurrentUser()));
    }

    @DeleteMapping("/deletion")
    public ResponseEntity<Map<String, Object>> cancelDeletion() {
        return ResponseEntity.ok(privacyService.cancelDeletion(userService.getCurrentUser()));
    }
}
