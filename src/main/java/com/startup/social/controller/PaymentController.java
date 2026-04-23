package com.startup.social.controller;

import com.startup.social.dto.PaymentInitResponseDTO;
import com.startup.social.dto.PaymentWebhookRequestDTO;
import com.startup.social.service.PaymentService;
import com.startup.social.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final UserService userService;

    public PaymentController(PaymentService paymentService, UserService userService) {
        this.paymentService = paymentService;
        this.userService = userService;
    }

    @PostMapping("/checkout/init")
    public ResponseEntity<PaymentInitResponseDTO> initCheckout(@RequestParam Long reservationId) {
        return ResponseEntity.ok(paymentService.initializeEventCheckout(userService.getCurrentUser(), reservationId));
    }

    @PostMapping("/webhooks/iyzico")
    public ResponseEntity<Map<String, String>> webhook(@RequestBody PaymentWebhookRequestDTO request) {
        paymentService.handlePaymentWebhook(request);
        return ResponseEntity.ok(Map.of("status", "processed"));
    }
}
