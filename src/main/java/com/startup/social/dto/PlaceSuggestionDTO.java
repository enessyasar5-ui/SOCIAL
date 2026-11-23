package com.startup.social.dto;

/**
 * Adres arama kutusunda kullanıcı yazarken çıkan tek bir öneri satırı.
 * Örn: primaryText = "Kadıköy İskelesi", secondaryText = "Kadıköy/İstanbul".
 * Koordinat burada yok: öneri seçilince placeId ile /api/places/{placeId} çağrılır.
 */
public record PlaceSuggestionDTO(
        String placeId,
        String primaryText,
        String secondaryText
) {
}
