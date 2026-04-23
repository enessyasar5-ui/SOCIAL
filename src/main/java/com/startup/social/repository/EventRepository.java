package com.startup.social.repository;

import com.startup.social.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, Long> {
    @EntityGraph(attributePaths = {"venue", "company"})
    List<Event> findAllByOrderByEventDateAsc();

    @Override
    @EntityGraph(attributePaths = {"venue", "company"})
    Optional<Event> findById(Long id);
}
