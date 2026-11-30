package com.startup.social.controller;

import com.startup.social.dto.TripLocationDTO;
import com.startup.social.entity.TripSession;
import com.startup.social.entity.TripSessionStatus;
import com.startup.social.repository.TripSessionRepository;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;

import java.security.Principal;

/**
 * Sürücünün canlı konumunu yolculara aktarır.
 * Sürücü: STOMP SEND /app/trip/{tripId}/location  →  Yolcu: SUBSCRIBE /topic/trip/{tripId}/location
 */
@Controller
public class TripLocationController {

    private final SimpMessagingTemplate messagingTemplate;
    private final TripSessionRepository tripSessionRepository;
    private final com.startup.social.service.LiveLocationStore liveLocationStore;
    private final com.startup.social.feature.push.ApproachNotifier approachNotifier;

    public TripLocationController(SimpMessagingTemplate messagingTemplate,
                                  TripSessionRepository tripSessionRepository,
                                  com.startup.social.service.LiveLocationStore liveLocationStore,
                                  com.startup.social.feature.push.ApproachNotifier approachNotifier) {
        this.messagingTemplate = messagingTemplate;
        this.tripSessionRepository = tripSessionRepository;
        this.liveLocationStore = liveLocationStore;
        this.approachNotifier = approachNotifier;
    }

    @MessageMapping("/trip/{tripId}/location")
    @Transactional(readOnly = true) // routeOffer.driver lazy alanına erişim için
    public void relayLocation(@DestinationVariable Long tripId,
                              TripLocationDTO location,
                              Principal principal) {
        TripSession session = tripSessionRepository.findById(tripId).orElse(null);
        if (session == null || session.getStatus() != TripSessionStatus.STARTED) {
            return; // yalnızca aktif sürüş
        }
        if (principal == null
                || session.getRouteOffer() == null
                || session.getRouteOffer().getDriver() == null
                || session.getRouteOffer().getDriver().getEmail() == null
                || !session.getRouteOffer().getDriver().getEmail().equalsIgnoreCase(principal.getName())) {
            return; // yalnızca o sürüşün sürücüsü yayınlayabilir
        }
        location.setTripId(tripId);
        liveLocationStore.update(tripId, location.getLatitude(), location.getLongitude());
        approachNotifier.onDriverLocation(tripId, location.getLatitude(), location.getLongitude());
        messagingTemplate.convertAndSend("/topic/trip/" + tripId + "/location", location);
    }
}
