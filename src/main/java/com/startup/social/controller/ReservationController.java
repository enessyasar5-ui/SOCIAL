package com.startup.social.controller;

import com.startup.social.dto.ReservationResponseDTO;
import com.startup.social.service.ReservationService;
import com.startup.social.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService reservationService;
    private final UserService userService;

    public ReservationController(ReservationService reservationService, UserService userService) {
        this.reservationService = reservationService;
        this.userService = userService;
    }

    @PostMapping("/events/{eventId}")
    public ResponseEntity<ReservationResponseDTO> makeReservation(
            @PathVariable Long eventId,
            @RequestParam(required = false) Long packageId,
            @RequestParam(required = false, defaultValue = "false") boolean byCar) {
        return ResponseEntity.ok(reservationService.makeReservation(userService.getCurrentUser(), eventId, packageId, byCar));
    }

    /** Rezervasyonu iptal et (özellik: reservation-cancel). */
    @PostMapping("/{id}/cancel")
    public ResponseEntity<ReservationResponseDTO> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.cancel(userService.getCurrentUser(), id));
    }

    @GetMapping
    public ResponseEntity<List<ReservationResponseDTO>> getAll() {
        return ResponseEntity.ok(reservationService.findAll(userService.getCurrentUser()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReservationResponseDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.findById(userService.getCurrentUser(), id));
    }
}
