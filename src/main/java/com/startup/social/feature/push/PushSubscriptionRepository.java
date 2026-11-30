package com.startup.social.feature.push;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PushSubscriptionRepository extends JpaRepository<PushSubscription, Long> {

    List<PushSubscription> findAllByUser_Id(Long userId);

    Optional<PushSubscription> findByEndpoint(String endpoint);
}
