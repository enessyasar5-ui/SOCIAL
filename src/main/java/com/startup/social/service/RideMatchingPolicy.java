package com.startup.social.service;

public final class RideMatchingPolicy {

    public static final int MAX_PICKUP_WALK_METERS = 1_000;
    public static final int MAX_DESTINATION_WALK_METERS = 1_000;
    public static final int WALK_WARNING_METERS = 500;
    public static final int MIN_PICKUP_DROPOFF_ROUTE_GAP_METERS = 100;

    private RideMatchingPolicy() {
    }
}
