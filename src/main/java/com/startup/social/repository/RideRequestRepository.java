package com.startup.social.repository;

import com.startup.social.entity.RideRequest;
import com.startup.social.entity.RideRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;

public interface RideRequestRepository extends JpaRepository<RideRequest, Long> {

    // NOT: @EntityGraph YOK — bilerek. routeOffer'ın aynı session'da yeni kaydedildiği
    // durumda (createRouteOffer) derin graph hydration Hibernate 6.6 NPE'sine giriyor
    // (EntityInitializerImpl.resolveInstanceSubInitializers → entityEntry null). Lazy
    // bırakıp DB seviyesinde statüye göre filtreleyince bu yol tetiklenmez.
    List<RideRequest> findAllByRouteOfferIdAndStatus(Long routeOfferId, RideRequestStatus status);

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

    /** WebSocket abonelik yetkisi: bu yolcunun bu rotada canli (bekleyen/onayli) talebi var mi? */
    boolean existsByRouteOffer_IdAndPassenger_EmailIgnoreCaseAndStatusIn(Long routeOfferId,
                                                                         String passengerEmail,
                                                                         java.util.Collection<RideRequestStatus> statuses);
}
