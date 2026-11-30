package com.startup.social.controller;

import com.startup.social.exception.BadRequestException;
import com.startup.social.exception.NotFoundException;

import com.startup.social.dto.PlaceDTO;
import com.startup.social.dto.PlaceSuggestionDTO;
import com.startup.social.service.GooglePlacesService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Adres arama uç noktaları. Giriş yapmış kullanıcı ister (SecurityConfig'te
 * anyRequest().authenticated()) — böylece dışarıdan biri bizim Google kotamızı harcayamaz.
 *
 *   GET /api/places/autocomplete?q=kadıköy&sessionToken=...&lat=..&lng=..
 *   GET /api/places/{placeId}?sessionToken=...
 *   GET /api/places/reverse?lat=..&lng=..
 */
@RestController
@RequestMapping("/api/places")
public class PlaceController {

    private static final int MIN_QUERY_LENGTH = 2;
    private static final int MAX_QUERY_LENGTH = 120;

    private final GooglePlacesService placesService;

    public PlaceController(GooglePlacesService placesService) {
        this.placesService = placesService;
    }

    @GetMapping("/autocomplete")
    public ResponseEntity<List<PlaceSuggestionDTO>> autocomplete(@RequestParam("q") String query,
                                                                 @RequestParam(required = false) String sessionToken,
                                                                 @RequestParam(required = false) Double lat,
                                                                 @RequestParam(required = false) Double lng) {
        String trimmed = query.trim();
        if (trimmed.length() < MIN_QUERY_LENGTH) {
            return ResponseEntity.ok(List.of()); // 1 harfle Google'a gitmeye değmez
        }
        if (trimmed.length() > MAX_QUERY_LENGTH) {
            throw new BadRequestException("Search text is too long");
        }
        return ResponseEntity.ok(placesService.autocomplete(trimmed, sessionToken, lat, lng));
    }

    // "reverse" sabit yolu {placeId}'den önce eşleşsin diye ayrı tanımlı; Spring sabit yolu öncelikli seçer.
    @GetMapping("/reverse")
    public ResponseEntity<PlaceDTO> reverse(@RequestParam double lat, @RequestParam double lng) {
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            throw new BadRequestException("Invalid coordinates");
        }
        return placesService.reverseGeocode(lat, lng)
                .map(ResponseEntity::ok)
                .orElseThrow(() -> new NotFoundException("Address not found"));
    }

    @GetMapping("/{placeId}")
    public ResponseEntity<PlaceDTO> getPlace(@PathVariable String placeId,
                                             @RequestParam(required = false) String sessionToken) {
        return placesService.getPlace(placeId, sessionToken)
                .map(ResponseEntity::ok)
                .orElseThrow(() -> new NotFoundException("Place not found"));
    }
}
