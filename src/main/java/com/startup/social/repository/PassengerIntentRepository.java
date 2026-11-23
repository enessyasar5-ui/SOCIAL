package com.startup.social.repository;

import com.startup.social.entity.ContextType;
import com.startup.social.entity.PassengerIntent;
import com.startup.social.entity.PassengerIntentStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PassengerIntentRepository extends JpaRepository<PassengerIntent, Long> {

    @EntityGraph(attributePaths = {"passenger"})
    List<PassengerIntent> findAllByStatusAndContextAndExpiresAtAfter(
            PassengerIntentStatus status, ContextType context, LocalDateTime now);

    Optional<PassengerIntent> findFirstByPassenger_IdAndStatusOrderByCreatedAtDesc(
            Long passengerId, PassengerIntentStatus status);
}
