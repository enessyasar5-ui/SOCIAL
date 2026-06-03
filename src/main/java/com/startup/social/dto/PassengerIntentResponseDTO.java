package com.startup.social.dto;

import java.time.LocalDateTime;

public class PassengerIntentResponseDTO {

    private Long id;
    private double pickupLatitude;
    private double pickupLongitude;
    private double dropoffLatitude;
    private double dropoffLongitude;
    private Double snappedPickupLatitude;
    private Double snappedPickupLongitude;
    private Double snappedDropoffLatitude;
    private Double snappedDropoffLongitude;
    private Long matchedRouteOfferId;
    private String status;
    private String context;
    private LocalDateTime createdAt;
    private LocalDateTime expiresAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public double getPickupLatitude() { return pickupLatitude; }
    public void setPickupLatitude(double v) { this.pickupLatitude = v; }

    public double getPickupLongitude() { return pickupLongitude; }
    public void setPickupLongitude(double v) { this.pickupLongitude = v; }

    public double getDropoffLatitude() { return dropoffLatitude; }
    public void setDropoffLatitude(double v) { this.dropoffLatitude = v; }

    public double getDropoffLongitude() { return dropoffLongitude; }
    public void setDropoffLongitude(double v) { this.dropoffLongitude = v; }

    public Double getSnappedPickupLatitude() { return snappedPickupLatitude; }
    public void setSnappedPickupLatitude(Double v) { this.snappedPickupLatitude = v; }

    public Double getSnappedPickupLongitude() { return snappedPickupLongitude; }
    public void setSnappedPickupLongitude(Double v) { this.snappedPickupLongitude = v; }

    public Double getSnappedDropoffLatitude() { return snappedDropoffLatitude; }
    public void setSnappedDropoffLatitude(Double v) { this.snappedDropoffLatitude = v; }

    public Double getSnappedDropoffLongitude() { return snappedDropoffLongitude; }
    public void setSnappedDropoffLongitude(Double v) { this.snappedDropoffLongitude = v; }

    public Long getMatchedRouteOfferId() { return matchedRouteOfferId; }
    public void setMatchedRouteOfferId(Long v) { this.matchedRouteOfferId = v; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getContext() { return context; }
    public void setContext(String context) { this.context = context; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
}
