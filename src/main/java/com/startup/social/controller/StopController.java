package com.startup.social.controller;

import com.startup.social.exception.EnumParam;

import jakarta.validation.Valid;

import com.startup.social.dto.StopSuggestionRequestDTO;
import com.startup.social.dto.VirtualStopResponseDTO;
import com.startup.social.entity.ContextType;
import com.startup.social.service.TransportService;
import com.startup.social.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/stops")
public class StopController {

    private final TransportService transportService;
    private final UserService userService;

    public StopController(TransportService transportService, UserService userService) {
        this.transportService = transportService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<VirtualStopResponseDTO>> getStops(@RequestParam(defaultValue = "INDIVIDUAL") String context) {
        ContextType contextType = EnumParam.parse(ContextType.class, context, "context");
        return ResponseEntity.ok(transportService.listStops(contextType, userService.getCurrentUser()));
    }

    @PostMapping("/suggestions")
    public ResponseEntity<VirtualStopResponseDTO> suggestStop(@RequestBody @Valid StopSuggestionRequestDTO request) {
        return ResponseEntity.ok(transportService.createStopSuggestion(userService.getCurrentUser(), request));
    }
}
