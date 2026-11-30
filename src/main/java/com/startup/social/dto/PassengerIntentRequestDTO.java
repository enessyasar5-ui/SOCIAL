package com.startup.social.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public class PassengerIntentRequestDTO {

    @NotNull
    @DecimalMin("-90")
    @DecimalMax("90")
    private Double pickupLatitude;
    @NotNull
    @DecimalMin("-180")
    @DecimalMax("180")
    private Double pickupLongitude;
    @NotNull
    @DecimalMin("-90")
    @DecimalMax("90")
    private Double dropoffLatitude;
    @NotNull
    @DecimalMin("-180")
    @DecimalMax("180")
    private Double dropoffLongitude;
    private String context; // "INDIVIDUAL" | "COMPANY"

    public Double getPickupLatitude() { return pickupLatitude; }
    public void setPickupLatitude(Double pickupLatitude) { this.pickupLatitude = pickupLatitude; }

    public Double getPickupLongitude() { return pickupLongitude; }
    public void setPickupLongitude(Double pickupLongitude) { this.pickupLongitude = pickupLongitude; }

    public Double getDropoffLatitude() { return dropoffLatitude; }
    public void setDropoffLatitude(Double dropoffLatitude) { this.dropoffLatitude = dropoffLatitude; }

    public Double getDropoffLongitude() { return dropoffLongitude; }
    public void setDropoffLongitude(Double dropoffLongitude) { this.dropoffLongitude = dropoffLongitude; }

    public String getContext() { return context; }
    public void setContext(String context) { this.context = context; }
}
