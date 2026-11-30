package com.startup.social.feature.safety;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TripShareLinkRepository extends JpaRepository<TripShareLink, Long> {

    Optional<TripShareLink> findByToken(String token);
}
