package com.startup.social.service;

import com.startup.social.dto.EventCreateRequestDTO;
import com.startup.social.dto.EventResponseDTO;
import com.startup.social.entity.Company;
import com.startup.social.entity.CompanyMembership;
import com.startup.social.entity.ContextType;
import com.startup.social.entity.Event;
import com.startup.social.entity.EventPaymentMode;
import com.startup.social.entity.EventVisibility;
import com.startup.social.entity.User;
import com.startup.social.entity.Venue;
import com.startup.social.repository.CompanyMembershipRepository;
import com.startup.social.repository.CompanyRepository;
import com.startup.social.repository.EventRepository;
import com.startup.social.repository.VenueRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final VenueRepository venueRepository;
    private final CompanyRepository companyRepository;
    private final CompanyMembershipRepository companyMembershipRepository;

    public EventService(EventRepository eventRepository,
                        VenueRepository venueRepository,
                        CompanyRepository companyRepository,
                        CompanyMembershipRepository companyMembershipRepository) {
        this.eventRepository = eventRepository;
        this.venueRepository = venueRepository;
        this.companyRepository = companyRepository;
        this.companyMembershipRepository = companyMembershipRepository;
    }

    @Transactional
    public EventResponseDTO save(EventCreateRequestDTO request, User creator) {
        Event event = new Event();
        event.setTitle(request.getTitle());
        event.setDescription(request.getDescription());
        event.setEventDate(request.getEventDate());
        event.setCapacity(request.getCapacity());
        event.setPrepaidAmount(request.getPrepaidAmount());
        event.setContext(ContextType.valueOf(request.getContext().toUpperCase(Locale.ROOT)));
        event.setVisibility(EventVisibility.valueOf(request.getVisibility().toUpperCase(Locale.ROOT)));
        event.setPaymentMode(EventPaymentMode.valueOf(request.getPaymentMode().toUpperCase(Locale.ROOT)));

        if (request.getVenueId() != null) {
            Venue venue = venueRepository.findById(request.getVenueId())
                    .orElseThrow(() -> new IllegalArgumentException("Venue not found with id: " + request.getVenueId()));
            event.setVenue(venue);
        }

        if (request.getCompanyId() != null) {
            Company company = companyRepository.findById(request.getCompanyId())
                    .orElseThrow(() -> new IllegalArgumentException("Company not found with id: " + request.getCompanyId()));
            event.setCompany(company);
        } else if (event.getContext() == ContextType.COMPANY) {
            CompanyMembership membership = companyMembershipRepository.findFirstByUserIdAndActiveTrue(creator.getId())
                    .orElseThrow(() -> new IllegalStateException("Company event creation requires an active company membership"));
            event.setCompany(membership.getCompany());
        }

        Event savedEvent = eventRepository.save(event);
        return convertToDTO(savedEvent);
    }

    public EventResponseDTO findById(Long id, User user) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found with id: " + id));
        validateVisibility(user, event);
        return convertToDTO(event);
    }

    @Transactional(readOnly = true)
    public List<EventResponseDTO> findAll(ContextType context, User user) {
        Optional<CompanyMembership> membership =
                companyMembershipRepository.findFirstByUserIdAndActiveTrue(user.getId());

        return eventRepository.findAllByOrderByEventDateAsc().stream()
                .filter(event -> event.getContext() == context)
                .filter(event -> {
                    if (context == ContextType.COMPANY) {
                        return membership.isPresent()
                                && event.getCompany() != null
                                && event.getCompany().getId().equals(membership.get().getCompany().getId());
                    }
                    return true;
                })
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    private void validateVisibility(User user, Event event) {
        if (event.getContext() != ContextType.COMPANY) {
            return;
        }

        CompanyMembership membership = companyMembershipRepository.findFirstByUserIdAndActiveTrue(user.getId())
                .orElseThrow(() -> new IllegalStateException("Company event access requires an active company membership"));

        if (event.getCompany() == null || !event.getCompany().getId().equals(membership.getCompany().getId())) {
            throw new IllegalStateException("This event belongs to a different company");
        }
    }

    private EventResponseDTO convertToDTO(Event event) {
        EventResponseDTO dto = new EventResponseDTO();
        dto.setId(event.getId());
        dto.setTitle(event.getTitle());
        dto.setDescription(event.getDescription());
        dto.setEventDate(event.getEventDate());
        dto.setCapacity(event.getCapacity());
        dto.setPrepaidAmount(event.getPrepaidAmount());
        if (event.getVenue() != null) {
            dto.setVenueId(event.getVenue().getId());
            dto.setVenueName(event.getVenue().getName());
        }
        if (event.getCompany() != null) {
            dto.setCompanyId(event.getCompany().getId());
            dto.setCompanyName(event.getCompany().getName());
        }
        dto.setContext(event.getContext().name());
        dto.setVisibility(event.getVisibility().name());
        dto.setPaymentMode(event.getPaymentMode().name());
        return dto;
    }
}
