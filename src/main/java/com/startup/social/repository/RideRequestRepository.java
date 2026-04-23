package com.startup.social.repository;

import com.startup.social.entity.RideRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;

public interface RideRequestRepository extends JpaRepository<RideRequest, Long> {
    @EntityGraph(attributePaths = {
            "routeOffer",
            "routeOffer.driver",
            "routeOffer.originStop",
            "routeOffer.destinationStop",
            "routeOffer.company",
            "passenger",
            "originStop",
            "destinationStop"
    })
    List<RideRequest> findAllByRouteOfferId(Long routeOfferId);

    @EntityGraph(attributePaths = {
            "routeOffer",
            "routeOffer.driver",
            "routeOffer.originStop",
            "routeOffer.destinationStop",
            "routeOffer.company",
            "passenger",
            "originStop",
            "destinationStop"
    })
    List<RideRequest> findAllByRouteOffer_Driver_IdOrderByCreatedAtDesc(Long driverId);

    @EntityGraph(attributePaths = {
            "routeOffer",
            "routeOffer.driver",
            "routeOffer.originStop",
            "routeOffer.destinationStop",
            "routeOffer.company",
            "passenger",
            "originStop",
            "destinationStop"
    })
    List<RideRequest> findAllByPassengerIdOrderByCreatedAtDesc(Long passengerId);
}
