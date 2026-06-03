package com.startup.social.dto;

public class PassengerIntentNotificationDTO {

    private final String type = "PASSENGER_INTENT";
    private Long intentId;
    private Long passengerId;
    private String passengerName;
    private Long virtualStopId;
    private String stopName;
    private double stopLatitude;
    private double stopLongitude;
    private Long routeOfferId;
    private String routeOriginName;
    private String routeDestinationName;
    private int distanceMeters;

    public PassengerIntentNotificationDTO() {}

    public String getType() { return type; }

    public Long getIntentId() { return intentId; }
    public void setIntentId(Long intentId) { this.intentId = intentId; }

    public Long getPassengerId() { return passengerId; }
    public void setPassengerId(Long passengerId) { this.passengerId = passengerId; }

    public String getPassengerName() { return passengerName; }
    public void setPassengerName(String passengerName) { this.passengerName = passengerName; }

    public Long getVirtualStopId() { return virtualStopId; }
    public void setVirtualStopId(Long virtualStopId) { this.virtualStopId = virtualStopId; }

    public String getStopName() { return stopName; }
    public void setStopName(String stopName) { this.stopName = stopName; }

    public double getStopLatitude() { return stopLatitude; }
    public void setStopLatitude(double stopLatitude) { this.stopLatitude = stopLatitude; }

    public double getStopLongitude() { return stopLongitude; }
    public void setStopLongitude(double stopLongitude) { this.stopLongitude = stopLongitude; }

    public Long getRouteOfferId() { return routeOfferId; }
    public void setRouteOfferId(Long routeOfferId) { this.routeOfferId = routeOfferId; }

    public String getRouteOriginName() { return routeOriginName; }
    public void setRouteOriginName(String routeOriginName) { this.routeOriginName = routeOriginName; }

    public String getRouteDestinationName() { return routeDestinationName; }
    public void setRouteDestinationName(String routeDestinationName) { this.routeDestinationName = routeDestinationName; }

    public int getDistanceMeters() { return distanceMeters; }
    public void setDistanceMeters(int distanceMeters) { this.distanceMeters = distanceMeters; }
}
