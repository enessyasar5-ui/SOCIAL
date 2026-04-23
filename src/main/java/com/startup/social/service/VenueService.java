package com.startup.social.service;

import com.startup.social.dto.VenueCreateRequestDTO;
import com.startup.social.dto.VenueResponseDTO;
import com.startup.social.entity.Venue;
import com.startup.social.repository.VenueRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class VenueService {

    private final VenueRepository venueRepository;

    public VenueService(VenueRepository venueRepository) {
        this.venueRepository = venueRepository;
    }

    @Transactional
    public VenueResponseDTO save(VenueCreateRequestDTO request) {
        Venue venue = new Venue();
        venue.setName(request.getName());
        venue.setAddress(request.getAddress());
        venue.setContactEmail(request.getContactEmail());
        venue.setAcceptsDriverPoints(request.getAcceptsDriverPoints() == null || request.getAcceptsDriverPoints());
        venue.setPointValueInTry(request.getPointValueInTry() == null || request.getPointValueInTry() <= 0
                ? DriverPointService.DEFAULT_POINT_VALUE_IN_TRY
                : request.getPointValueInTry());
        Venue savedVenue = venueRepository.save(venue);
        return convertToDTO(savedVenue);
    }

    @Transactional(readOnly = true)
    public VenueResponseDTO findById(Long id) {
        Venue venue = venueRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found with id: " + id));
        return convertToDTO(venue);
    }

    @Transactional(readOnly = true)
    public List<VenueResponseDTO> findAll() {
        return venueRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    private VenueResponseDTO convertToDTO(Venue venue) {
        VenueResponseDTO dto = new VenueResponseDTO();
        dto.setId(venue.getId());
        dto.setName(venue.getName());
        dto.setAddress(venue.getAddress());
        dto.setContactEmail(venue.getContactEmail());
        dto.setAcceptsDriverPoints(venue.isAcceptsDriverPoints());
        dto.setPointValueInTry(venue.getPointValueInTry());
        return dto;
    }
}
