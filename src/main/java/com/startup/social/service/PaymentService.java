package com.startup.social.service;

import com.startup.social.exception.BadRequestException;
import com.startup.social.exception.NotFoundException;
import com.startup.social.exception.ForbiddenException;
import com.startup.social.exception.ConflictException;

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
                .orElseThrow(() -> new NotFoundException("Reservation not found with id: " + reservationId));

        if (!reservation.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException("You can only initialize payment for your own reservation");
        }

        if (reservation.getStatus() != ReservationStatus.AWAITING_PAYMENT) {
            throw new ConflictException("This reservation does not require payment");
        }

        PaymentTransaction transaction = paymentTransactionRepository.findByReservationId(reservationId)
                .filter(existing -> existing.getStatus() == PaymentStatus.REQUIRES_ACTION)
                .orElseGet(() -> createEventTransaction(reservation));

        return toResponse(transaction, reservationId);
    }

    /** İmzası doğrulanmış sağlayıcı bildirimi (controller imzayı kontrol eder). */
    @Transactional
    public void handlePaymentWebhook(PaymentWebhookRequestDTO request) {
        if (request.getConversationId() == null || request.getStatus() == null) {
            throw new BadRequestException("Webhook conversationId ve status içermelidir");
        }
        PaymentStatus paymentStatus = parseFinalStatus(request.getStatus());

        paymentTransactionRepository.findByConversationId(request.getConversationId())
                .ifPresent(transaction -> applyEventPaymentResult(transaction, paymentStatus, request.getProviderPaymentId()));

        subscriptionTransactionRepository.findByConversationId(request.getConversationId())
                .ifPresent(transaction -> applySubscriptionPaymentResult(transaction, paymentStatus));
    }

    private void applyEventPaymentResult(PaymentTransaction transaction, PaymentStatus paymentStatus, String providerPaymentId) {
        transaction.setStatus(paymentStatus);
        transaction.setProviderPaymentId(providerPaymentId);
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
    }

    private void applySubscriptionPaymentResult(SubscriptionTransaction transaction, PaymentStatus paymentStatus) {
        transaction.setStatus(paymentStatus);
        subscriptionTransactionRepository.save(transaction);

        Subscription subscription = transaction.getSubscription();
        subscription.setStatus(paymentStatus == PaymentStatus.SUCCEEDED ? "ACTIVE" : "PAYMENT_FAILED");
        subscriptionRepository.save(subscription);
    }

    private static PaymentStatus parseFinalStatus(String raw) {
        try {
            PaymentStatus status = PaymentStatus.valueOf(raw.trim().toUpperCase(Locale.ROOT));
            if (status == PaymentStatus.SUCCEEDED || status == PaymentStatus.FAILED) {
                return status;
            }
        } catch (IllegalArgumentException ignored) {
            // aşağıda tek tip hata
        }
        throw new BadRequestException("Unsupported payment status: " + raw);
    }

    private PaymentTransaction createEventTransaction(Reservation reservation) {
        PaymentTransaction transaction = new PaymentTransaction();
        transaction.setReservation(reservation);
        transaction.setPaymentProvider("IYZICO_CHECKOUT_FORM");
        transaction.setConversationId(UUID.randomUUID().toString());
        transaction.setStatus(PaymentStatus.REQUIRES_ACTION);
        transaction.setPurpose(PaymentPurpose.EVENT);
        transaction.setPaidPrice(reservation.getAmountToPay());
        // Sahte ödeme sayfası adresi: iç eşleştirme anahtarını (conversationId) içermez.
        transaction.setPaymentPageUrl("https://sandbox.iyzico.com/mock-checkout/" + UUID.randomUUID());
        transaction.setCreatedAt(LocalDateTime.now());
        transaction.setUpdatedAt(LocalDateTime.now());
        return paymentTransactionRepository.save(transaction);
    }

    private PaymentInitResponseDTO toResponse(PaymentTransaction transaction, Long reservationId) {
        PaymentInitResponseDTO response = new PaymentInitResponseDTO();
        response.setReservationId(reservationId);
        response.setPaymentProvider(transaction.getPaymentProvider());
        response.setStatus(transaction.getStatus().name());
        response.setPaymentPageUrl(transaction.getPaymentPageUrl());
        return response;
    }
}
