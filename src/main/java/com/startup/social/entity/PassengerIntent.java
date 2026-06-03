package com.startup.social.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "passenger_intents", indexes = {
    @Index(name = "idx_intent_status", columnList = "status"),
    @Index(name = "idx_intent_passenger", columnList = "passenger_id")
})
public class PassengerIntent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "passenger_id", nullable = false)
    private User passenger;

    @Column(nullable = false)
    private double pickupLatitude;

    @Column(nullable = false)
    private double pickupLongitude;

    @Column(nullable = false)
    private double dropoffLatitude;

    @Column(nullable = false)
    private double dropoffLongitude;

    // Snap results — filled when matched to an active route
    private Double snappedPickupLatitude;
    private Double snappedPickupLongitude;
    private Double snappedDropoffLatitude;
    private Double snappedDropoffLongitude;

    private Long matchedRouteOfferId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PassengerIntentStatus status = PassengerIntentStatus.OPEN;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ContextType context = ContextType.INDIVIDUAL;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (expiresAt == null) expiresAt = createdAt.plusHours(2);
    }

    public Long getId() { return id; }

    public User getPassenger() { return passenger; }
    public void setPassenger(User passenger) { this.passenger = passenger; }

    public double getPickupLatitude() { return pickupLatitude; }
    public void setPickupLatitude(double pickupLatitude) { this.pickupLatitude = pickupLatitude; }

    public double getPickupLongitude() { return pickupLongitude; }
    public void setPickupLongitude(double pickupLongitude) { this.pickupLongitude = pickupLongitude; }

    public double getDropoffLatitude() { return dropoffLatitude; }
    public void setDropoffLatitude(double dropoffLatitude) { this.dropoffLatitude = dropoffLatitude; }

    public double getDropoffLongitude() { return dropoffLongitude; }
    public void setDropoffLongitude(double dropoffLongitude) { this.dropoffLongitude = dropoffLongitude; }

    public Double getSnappedPickupLatitude() { return snappedPickupLatitude; }
    public void setSnappedPickupLatitude(Double v) { this.snappedPickupLatitude = v; }

    public Double getSnappedPickupLongitude() { return snappedPickupLongitude; }
    public void setSnappedPickupLongitude(Double v) { this.snappedPickupLongitude = v; }

    public Double getSnappedDropoffLatitude() { return snappedDropoffLatitude; }
    public void setSnappedDropoffLatitude(Double v) { this.snappedDropoffLatitude = v; }

    public Double getSnappedDropoffLongitude() { return snappedDropoffLongitude; }
    public void setSnappedDropoffLongitude(Double v) { this.snappedDropoffLongitude = v; }

    public Long getMatchedRouteOfferId() { return matchedRouteOfferId; }
    public void setMatchedRouteOfferId(Long matchedRouteOfferId) { this.matchedRouteOfferId = matchedRouteOfferId; }

    public PassengerIntentStatus getStatus() { return status; }
    public void setStatus(PassengerIntentStatus status) { this.status = status; }

    public ContextType getContext() { return context; }
    public void setContext(ContextType context) { this.context = context; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
}
