package com.startup.social.repository;

import com.startup.social.entity.RouteOffer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RouteOfferRepository extends JpaRepository<RouteOffer, Long> {
    List<RouteOffer> findAllByOrderByDepartureTimeAsc();

    boolean existsByContextAndOriginStop_IdAndDestinationStop_Id(com.startup.social.entity.ContextType context,
                                                                 Long originStopId,
                                                                 Long destinationStopId);
}
