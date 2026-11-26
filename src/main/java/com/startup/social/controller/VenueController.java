package com.startup.social.controller;

import jakarta.validation.Valid;

import com.startup.social.dto.VenueCreateRequestDTO;
import com.startup.social.dto.VenueResponseDTO;
import com.startup.social.service.VenueService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/venues")
public class VenueController {

    private final VenueService venueService;

    public VenueController(VenueService venueService) {
        this.venueService = venueService;
    }

    @PostMapping
    public ResponseEntity<VenueResponseDTO> create(@RequestBody @Valid VenueCreateRequestDTO request) {
        return ResponseEntity.ok(venueService.save(request));
    }

    @GetMapping
    public ResponseEntity<List<VenueResponseDTO>> getAll() {
        return ResponseEntity.ok(venueService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<VenueResponseDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(venueService.findById(id));
    }
}
