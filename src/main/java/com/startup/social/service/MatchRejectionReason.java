package com.startup.social.service;

public enum MatchRejectionReason {
    NO_SEATS,
    WRONG_DIRECTION,
    PICKUP_TOO_FAR,
    DESTINATION_TOO_FAR,
    ROUTE_GEOMETRY_MISSING;

    public String legacyCode() {
        return switch (this) {
            case WRONG_DIRECTION -> "ROUTE_ORDER_MISMATCH";
            default -> name();
        };
    }
}
