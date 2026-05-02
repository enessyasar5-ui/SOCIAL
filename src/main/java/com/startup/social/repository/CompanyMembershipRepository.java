package com.startup.social.repository;

import com.startup.social.entity.CompanyMembership;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.Optional;

public interface CompanyMembershipRepository extends JpaRepository<CompanyMembership, Long> {
    @EntityGraph(attributePaths = "company")
    Optional<CompanyMembership> findFirstByUserIdAndActiveTrue(Long userId);
    boolean existsByUserIdAndActiveTrue(Long userId);

    @Transactional
    void deleteAllByUser_IdIn(Collection<Long> userIds);
}
