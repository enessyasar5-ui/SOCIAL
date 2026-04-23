package com.startup.social.repository;

import com.startup.social.entity.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    long countByEventId(Long eventId);

    @EntityGraph(attributePaths = {"user", "event", "event.venue", "event.company"})
    List<Reservation> findAllByEventId(Long eventId);

    @EntityGraph(attributePaths = {"user", "event", "event.venue", "event.company"})
    List<Reservation> findAllByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"user", "event", "event.venue", "event.company"})
    Optional<Reservation> findByIdAndUserId(Long id, Long userId);
}




