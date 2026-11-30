package com.startup.social.feature.referral;

import com.startup.social.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Özellik: referral. */
@RestController
public class ReferralController {

    private final ReferralService referralService;
    private final UserService userService;

    public ReferralController(ReferralService referralService, UserService userService) {
        this.referralService = referralService;
        this.userService = userService;
    }

    @GetMapping("/api/referrals/me")
    public ResponseEntity<ReferralService.ReferralSummary> me() {
        return ResponseEntity.ok(referralService.summary(userService.getCurrentUser()));
    }
}
