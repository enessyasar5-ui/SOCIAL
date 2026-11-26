package com.startup.social.repository;

import org.springframework.data.repository.query.Param;

import org.springframework.data.jpa.repository.Query;

import org.springframework.data.jpa.repository.Lock;

import jakarta.persistence.LockModeType;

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

    /** Kapasite kontrolu icin satir kilidi: ayni etkinlige es zamanli rezervasyonlar sirayla islenir. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Event e where e.id = :id")
    Optional<Event> findByIdForUpdate(@Param("id") Long id);
}
