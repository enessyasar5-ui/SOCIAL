package com.startup.social.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "route_offers")
@Getter
@Setter
@NoArgsConstructor
public class RouteOffer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "driver_id", nullable = false)
    private User driver;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContextType context;

    @Column(nullable = false)
    private LocalDateTime departureTime;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "origin_stop_id", nullable = false)
    private VirtualStop originStop;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "destination_stop_id", nullable = false)
    private VirtualStop destinationStop;

    @Column(nullable = false)
    private int availableSeats;

    @Column(nullable = false)
    private boolean companyOnly;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id")
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id")
    private Company company;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String routeEncodedPolyline;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String routePathJson;

    @Column
    private Integer routeDistanceMeters;

    @Column
    private Integer routeDurationSeconds;

    @Column
    private String routingProvider;

    @Column
    private LocalDateTime routingComputedAt;

    @Column(nullable = false)
    private int coveredStopCount = 0;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String coveredStopIdsJson;

    // Rotanın durak parçaları [{startMeters,endMeters,kind}] JSON (NO_STOP / BUS_STOP_ONLY / SIDE_STREET).
    // Adımlar (routeStepsJson) varsa okunurken onlardan yeniden hesaplanır; bu alan eski rotalar için yedek.
    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String noStopRangesJson;

    // Google rota adımları [{startMeters,endMeters,maneuver,instructions}] JSON. Durak kuralları değişince
    // rota Google'a yeniden sorulmadan yeniden sınıflandırılır. "[]" = denendi, adım bulunamadı (eski rota).
    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String routeStepsJson;

    @Column
    private String routeCandidateSource;

    @Column
    private String routeCandidateWarning;

    @Column
    private String notes;
}
