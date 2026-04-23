package com.startup.social.repository;

import com.startup.social.entity.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    Optional<PaymentTransaction> findByConversationId(String conversationId);
    Optional<PaymentTransaction> findByReservationId(Long reservationId);
}
