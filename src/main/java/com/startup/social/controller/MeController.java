package com.startup.social.controller;

import com.startup.social.dto.DriverCommuteLocationRequestDTO;
import com.startup.social.dto.MeResponseDTO;
import com.startup.social.dto.UpdateContextRequestDTO;
import com.startup.social.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me")
public class MeController {

    private final UserService userService;

    public MeController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<MeResponseDTO> me() {
        return ResponseEntity.ok(userService.getCurrentUserProfile());
    }

    @PatchMapping("/context")
    public ResponseEntity<MeResponseDTO> updateContext(@RequestBody UpdateContextRequestDTO request) {
        return ResponseEntity.ok(userService.updateContext(request.getActiveContext()));
    }

    @PatchMapping("/commute-locations")
    public ResponseEntity<MeResponseDTO> updateCommuteLocations(@RequestBody DriverCommuteLocationRequestDTO request) {
        return ResponseEntity.ok(userService.updateCommuteLocations(request));
    }
}
