package com.startup.social.controller;

import com.startup.social.service.TransportService;
import com.startup.social.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Etkinliğe birlikte git (özellik: event-rides): bu etkinliğe giden sürüşler. */
@RestController
public class EventRideController {

    private final TransportService transportService;
    private final UserService userService;

    public EventRideController(TransportService transportService, UserService userService) {
        this.transportService = transportService;
        this.userService = userService;
    }

    @GetMapping("/api/events/{id}/rides")
    public ResponseEntity<List<TransportService.EventRideView>> rides(@PathVariable Long id) {
        return ResponseEntity.ok(transportService.listEventRides(userService.getCurrentUser(), id));
    }
}
