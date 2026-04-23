package com.startup.social.service;

import com.startup.social.dto.ReservationResponseDTO;
import com.startup.social.entity.CompanyMembership;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.Event;
import com.startup.social.entity.EventPaymentMode;
import com.startup.social.entity.Reservation;
import com.startup.social.entity.ReservationStatus;
import com.startup.social.entity.User;
import com.startup.social.repository.CompanyMembershipRepository;
import com.startup.social.repository.EventRepository;
import com.startup.social.repository.ReservationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final EventRepository eventRepository;
    private final CompanyMembershipRepository companyMembershipRepository;

    public ReservationService(ReservationRepository reservationRepository,
                              EventRepository eventRepository,
                              CompanyMembershipRepository companyMembershipRepository) {
        this.reservationRepository = reservationRepository;
        this.eventRepository = eventRepository;
        this.companyMembershipRepository = companyMembershipRepository;
    }

    @Transactional
    public ReservationResponseDTO makeReservation(User user, Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found with id: " + eventId));

        validateCompanyAccess(user, event);

        if (event.getEventDate().isBefore(LocalDateTime.now())) {
            throw new IllegalStateException("Cannot reserve: Event date has already passed for event id: " + eventId);
        }

        long currentReservationCount = reservationRepository.findAllByEventId(eventId).stream()
                .filter(existing -> EnumSet.of(
                        ReservationStatus.PENDING,
                        ReservationStatus.APPROVED,
                        ReservationStatus.AWAITING_PAYMENT,
                        ReservationStatus.CONFIRMED
                ).contains(existing.getStatus()))
                .count();

        if (currentReservationCount >= event.getCapacity()) {
            throw new IllegalStateException("Cannot reserve: Event capacity is full for event id: " + eventId);
        }

        boolean alreadyReserved = reservationRepository.findAllByEventId(eventId).stream()
                .anyMatch(existing -> existing.getUser().getId().equals(user.getId())
                        && EnumSet.of(
                        ReservationStatus.PENDING,
                        ReservationStatus.APPROVED,
                        ReservationStatus.AWAITING_PAYMENT,
                        ReservationStatus.CONFIRMED
                ).contains(existing.getStatus()));

        if (alreadyReserved) {
            throw new IllegalStateException("User already has an active reservation for this event");
        }

        Reservation reservation = new Reservation();
        reservation.setUser(user);
        reservation.setEvent(event);
        reservation.setStatus(event.getPaymentMode() == EventPaymentMode.USER_PAID
                ? ReservationStatus.AWAITING_PAYMENT
                : ReservationStatus.CONFIRMED);
        reservation.setCreatedAt(LocalDateTime.now());
        reservation.setUpdatedAt(LocalDateTime.now());
        reservation.setAmountToPay(event.getPaymentMode() == EventPaymentMode.USER_PAID
                ? event.getPrepaidAmount()
                : BigDecimal.ZERO);

        Reservation savedReservation = reservationRepository.save(reservation);
        return convertToDTO(savedReservation);
    }

    @Transactional(readOnly = true)
    public ReservationResponseDTO findById(User user, Long id) {
        Reservation reservation = reservationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Reservation not found with id: " + id));
        return convertToDTO(reservation);
    }

    @Transactional(readOnly = true)
    public List<ReservationResponseDTO> findAll(User user) {
        List<Reservation> reservations = reservationRepository.findAllByUserIdOrderByCreatedAtDesc(user.getId());
        return reservations.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }


    private ReservationResponseDTO convertToDTO(Reservation reservation) {
        ReservationResponseDTO dto = new ReservationResponseDTO();
        dto.setId(reservation.getId());
        dto.setStatus(reservation.getStatus().name());
        dto.setCreatedAt(reservation.getCreatedAt());
        dto.setUserName(reservation.getUser().getFullName());
        dto.setEventTitle(reservation.getEvent().getTitle());
        dto.setVenueName(reservation.getEvent().getVenue() != null
                ? reservation.getEvent().getVenue().getName()
                : reservation.getEvent().getCompany() != null
                ? reservation.getEvent().getCompany().getName()
                : "Platform");
        dto.setPaymentRequired(reservation.getStatus() == ReservationStatus.AWAITING_PAYMENT);
        dto.setAmountToPay(reservation.getAmountToPay());
        return dto;
    }

    private void validateCompanyAccess(User user, Event event) {
        if (event.getContext() == ContextType.INDIVIDUAL) {
            return;
        }

        CompanyMembership membership = companyMembershipRepository.findFirstByUserIdAndActiveTrue(user.getId())
                .orElseThrow(() -> new IllegalStateException("Company event reservation requires an active company membership"));

        if (event.getCompany() == null || !event.getCompany().getId().equals(membership.getCompany().getId())) {
            throw new IllegalStateException("This company event belongs to a different company");
        }
    }
}
