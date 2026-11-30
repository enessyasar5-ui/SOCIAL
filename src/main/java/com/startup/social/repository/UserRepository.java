package com.startup.social.repository;

import com.startup.social.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    @EntityGraph(attributePaths = {"memberships", "memberships.company", "driverProfile"})
    Optional<User> findDetailedByEmail(String email);

    java.util.Optional<User> findByInviteCode(String inviteCode);

    long countByReferredBy_Id(Long userId);

    long countByReferredBy_IdAndReferralRewardedTrue(Long userId);

    java.util.List<User> findAllByDeletionRequestedAtBefore(java.time.LocalDateTime cutoff);
}
