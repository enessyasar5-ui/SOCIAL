package com.startup.social.dto;

/**
 * Koordinatı belli bir yer: öneri seçildiğinde ya da haritada bir noktaya
 * dokunulduğunda (ters geocode) döner. placeId ters geocode'da boş olabilir.
 */
public record PlaceDTO(
        String placeId,
        String name,
        String address,
        double latitude,
        double longitude
) {
}
