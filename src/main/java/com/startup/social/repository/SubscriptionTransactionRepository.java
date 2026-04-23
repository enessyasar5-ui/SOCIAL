package com.startup.social.repository;

import com.startup.social.entity.SubscriptionTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SubscriptionTransactionRepository extends JpaRepository<SubscriptionTransaction, Long> {
    Optional<SubscriptionTransaction> findByConversationId(String conversationId);
}
