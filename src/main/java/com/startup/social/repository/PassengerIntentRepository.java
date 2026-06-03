package com.startup.social.repository;

import com.startup.social.entity.ContextType;
import com.startup.social.entity.PassengerIntent;
import com.startup.social.entity.PassengerIntentStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PassengerIntentRepository extends JpaRepository<PassengerIntent, Long> {

    @EntityGraph(attributePaths = {"passenger"})
    List<PassengerIntent> findAllByStatusAndContextAndExpiresAtAfter(
            PassengerIntentStatus status, ContextType context, LocalDateTime now);

    Optional<PassengerIntent> findFirstByPassenger_IdAndStatusOrderByCreatedAtDesc(
            Long passengerId, PassengerIntentStatus status);

    @Transactional
    @Modifying
    @Query("UPDATE PassengerIntent i SET i.status = 'EXPIRED' WHERE i.expiresAt < :now AND i.status = 'OPEN'")
    int expireStale(@Param("now") LocalDateTime now);
}
