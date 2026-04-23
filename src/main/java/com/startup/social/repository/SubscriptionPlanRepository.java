package com.startup.social.repository;

import com.startup.social.entity.SubscriptionPlan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SubscriptionPlanRepository extends JpaRepository<SubscriptionPlan, Long> {
    List<SubscriptionPlan> findAllByActiveTrueOrderByPriceAsc();
    Optional<SubscriptionPlan> findByName(String name);
}
