package com.startup.social.controller;

import jakarta.validation.Valid;

import com.startup.social.dto.SubscriptionPlanResponseDTO;
import com.startup.social.dto.SubscriptionCheckoutRequestDTO;
import com.startup.social.dto.SubscriptionCheckoutResponseDTO;
import com.startup.social.service.SubscriptionService;
import com.startup.social.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;
    private final UserService userService;

    public SubscriptionController(SubscriptionService subscriptionService, UserService userService) {
        this.subscriptionService = subscriptionService;
        this.userService = userService;
    }

    @GetMapping("/plans")
    public ResponseEntity<List<SubscriptionPlanResponseDTO>> getPlans() {
        return ResponseEntity.ok(subscriptionService.listPlans());
    }

    @PostMapping("/checkout/init")
    public ResponseEntity<SubscriptionCheckoutResponseDTO> initCheckout(@RequestBody @Valid SubscriptionCheckoutRequestDTO request) {
        return ResponseEntity.ok(subscriptionService.initializeCheckout(userService.getCurrentUser(), request.getPlanId()));
    }
}
