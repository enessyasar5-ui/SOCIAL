package com.startup.social.service;

import com.startup.social.dto.PaymentInitResponseDTO;
import com.startup.social.dto.PaymentWebhookRequestDTO;
import com.startup.social.entity.PaymentPurpose;
import com.startup.social.entity.PaymentStatus;
import com.startup.social.entity.PaymentTransaction;
import com.startup.social.entity.Reservation;
import com.startup.social.entity.ReservationStatus;
import com.startup.social.entity.Subscription;
import com.startup.social.entity.SubscriptionTransaction;
import com.startup.social.entity.User;
import com.startup.social.repository.PaymentTransactionRepository;
import com.startup.social.repository.ReservationRepository;
import com.startup.social.repository.SubscriptionRepository;
import com.startup.social.repository.SubscriptionTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentTransactionRepository paymentTransactionRepository;
    private final ReservationRepository reservationRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionTransactionRepository subscriptionTransactionRepository;

    public PaymentService(PaymentTransactionRepository paymentTransactionRepository,
                          ReservationRepository reservationRepository,
                          SubscriptionRepository subscriptionRepository,
                          SubscriptionTransactionRepository subscriptionTransactionRepository) {
        this.paymentTransactionRepository = paymentTransactionRepository;
        this.reservationRepository = reservationRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.subscriptionTransactionRepository = subscriptionTransactionRepository;
    }

    @Transactional
    public PaymentInitResponseDTO initializeEventCheckout(User user, Long reservationId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Reservation not found with id: " + reservationId));

        if (!reservation.getUser().getId().equals(user.getId())) {
            throw new IllegalStateException("You can only initialize payment for your own reservation");
        }

        if (reservation.getStatus() != ReservationStatus.AWAITING_PAYMENT) {
            throw new IllegalStateException("This reservation does not require payment");
        }

        PaymentTransaction transaction = paymentTransactionRepository.findByReservationId(reservationId)
                .filter(existing -> existing.getStatus() == PaymentStatus.REQUIRES_ACTION)
                .orElseGet(() -> createEventTransaction(reservation));

        return toResponse(transaction, reservationId);
    }

    @Transactional
    public void handlePaymentWebhook(PaymentWebhookRequestDTO request) {
        PaymentStatus paymentStatus = PaymentStatus.valueOf(request.getStatus().toUpperCase(Locale.ROOT));

        paymentTransactionRepository.findByConversationId(request.getConversationId())
                .ifPresent(transaction -> {
                    transaction.setStatus(paymentStatus);
                    transaction.setProviderPaymentId(request.getProviderPaymentId());
                    transaction.setUpdatedAt(LocalDateTime.now());
                    paymentTransactionRepository.save(transaction);

                    Reservation reservation = transaction.getReservation();
                    if (reservation != null) {
                        reservation.setStatus(paymentStatus == PaymentStatus.SUCCEEDED
                                ? ReservationStatus.CONFIRMED
                                : ReservationStatus.PAYMENT_FAILED);
                        reservation.setUpdatedAt(LocalDateTime.now());
                        reservationRepository.save(reservation);
                    }
                });

        subscriptionTransactionRepository.findByConversationId(request.getConversationId())
                .ifPresent(transaction -> {
                    transaction.setStatus(paymentStatus);
                    subscriptionTransactionRepository.save(transaction);

                    Subscription subscription = transaction.getSubscription();
                    subscription.setStatus(paymentStatus == PaymentStatus.SUCCEEDED ? "ACTIVE" : "PAYMENT_FAILED");
                    subscriptionRepository.save(subscription);
                });
    }

    private PaymentTransaction createEventTransaction(Reservation reservation) {
        PaymentTransaction transaction = new PaymentTransaction();
        transaction.setReservation(reservation);
        transaction.setPaymentProvider("IYZICO_CHECKOUT_FORM");
        transaction.setConversationId(UUID.randomUUID().toString());
        transaction.setStatus(PaymentStatus.REQUIRES_ACTION);
        transaction.setPurpose(PaymentPurpose.EVENT);
        transaction.setPaidPrice(reservation.getAmountToPay());
        transaction.setPaymentPageUrl("https://sandbox.iyzico.com/mock-checkout/" + transaction.getConversationId());
        transaction.setCreatedAt(LocalDateTime.now());
        transaction.setUpdatedAt(LocalDateTime.now());
        return paymentTransactionRepository.save(transaction);
    }

    private PaymentInitResponseDTO toResponse(PaymentTransaction transaction, Long reservationId) {
        PaymentInitResponseDTO response = new PaymentInitResponseDTO();
        response.setReservationId(reservationId);
        response.setConversationId(transaction.getConversationId());
        response.setPaymentProvider(transaction.getPaymentProvider());
        response.setStatus(transaction.getStatus().name());
        response.setPaymentPageUrl(transaction.getPaymentPageUrl());
        return response;
    }
}
