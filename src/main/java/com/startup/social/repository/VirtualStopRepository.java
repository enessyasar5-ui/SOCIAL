package com.startup.social.repository;

import com.startup.social.entity.VirtualStop;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VirtualStopRepository extends JpaRepository<VirtualStop, Long> {
    Optional<VirtualStop> findFirstByName(String name);

    Optional<VirtualStop> findFirstByCreatedBy_IdAndTemporaryStopTrueAndLatitudeBetweenAndLongitudeBetween(
            Long createdByUserId,
            Double minLatitude,
            Double maxLatitude,
            Double minLongitude,
            Double maxLongitude
    );
}
