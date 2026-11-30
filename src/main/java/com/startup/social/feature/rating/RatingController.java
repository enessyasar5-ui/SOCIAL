package com.startup.social.feature.rating;

import com.startup.social.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Puanlama ve şikâyet uçları. Admin uçları /api/admin/** altında (SecurityConfig: ROLE_ADMIN).
 */
@RestController
public class RatingController {

    private final RatingService ratingService;
    private final UserService userService;

    public RatingController(RatingService ratingService, UserService userService) {
        this.ratingService = ratingService;
        this.userService = userService;
    }

    @PostMapping("/api/ratings")
    public ResponseEntity<RatingService.RatingSummary> rate(@RequestBody RatingService.RatingRequest request) {
        return ResponseEntity.ok(ratingService.rate(userService.getCurrentUser(), request));
    }

    @GetMapping("/api/ratings/pending")
    public ResponseEntity<List<RatingService.PendingRating>> pending() {
        return ResponseEntity.ok(ratingService.pending(userService.getCurrentUser()));
    }

    @GetMapping("/api/ratings/users/{userId}")
    public ResponseEntity<RatingService.RatingSummary> summary(@PathVariable Long userId) {
        return ResponseEntity.ok(ratingService.summary(userId));
    }

    @PostMapping("/api/reports")
    public ResponseEntity<RatingService.ReportView> report(@RequestBody RatingService.ReportRequest request) {
        return ResponseEntity.ok(ratingService.report(userService.getCurrentUser(), request));
    }

    @GetMapping("/api/admin/reports")
    public ResponseEntity<List<RatingService.ReportView>> openReports() {
        return ResponseEntity.ok(ratingService.openReports());
    }

    @PatchMapping("/api/admin/reports/{id}")
    public ResponseEntity<RatingService.ReportView> updateReport(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(ratingService.updateReport(id, body.get("status"), body.get("adminNote")));
    }
}
