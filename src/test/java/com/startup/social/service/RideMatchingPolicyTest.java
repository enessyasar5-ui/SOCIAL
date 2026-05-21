package com.startup.social.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class RideMatchingPolicyTest {

    @Test
    void walkLimitsMatchProductRules() {
        assertThat(RideMatchingPolicy.MAX_PICKUP_WALK_METERS).isEqualTo(1_000);
        assertThat(RideMatchingPolicy.MAX_DESTINATION_WALK_METERS).isEqualTo(1_000);
        assertThat(RideMatchingPolicy.WALK_WARNING_METERS).isEqualTo(500);
        assertThat(RideMatchingPolicy.MIN_PICKUP_DROPOFF_ROUTE_GAP_METERS).isEqualTo(100);
    }

    @Test
    void wrongDirectionMapsToLegacyCodeForBackwardCompatibility() {
        assertThat(MatchRejectionReason.WRONG_DIRECTION.legacyCode()).isEqualTo("ROUTE_ORDER_MISMATCH");
        assertThat(MatchRejectionReason.PICKUP_TOO_FAR.legacyCode()).isEqualTo("PICKUP_TOO_FAR");
        assertThat(MatchRejectionReason.NO_SEATS.legacyCode()).isEqualTo("NO_SEATS");
    }
}
