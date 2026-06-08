package com.startup.social.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "events")
@Getter
@Setter
@NoArgsConstructor
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    private LocalDateTime eventDate;

    @Column(nullable = false)
    private int capacity;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal prepaidAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContextType context = ContextType.INDIVIDUAL;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EventVisibility visibility = EventVisibility.PUBLIC;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EventPaymentMode paymentMode = EventPaymentMode.USER_PAID;

    // nullable: ddl-auto=update mevcut satırlara NOT NULL kolon eklerken patlamasın;
    // eski/boş kayıtlar seed backfill ile OTHER'a çekilir, okurken null -> OTHER muamelesi.
    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    private EventType type = EventType.OTHER;

    /** Zincir etkinlik etiketi (ör. "Bornova → Küçükpark"); null ise tekil etkinlik. */
    @Column
    private String chainLabel;

    @OneToMany(mappedBy = "event", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC, id ASC")
    private List<EventStage> stages = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "venue_id")
    private Venue venue;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id")
    private Company company;

    @OneToMany(mappedBy = "event", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Reservation> reservations = new ArrayList<>();

    @OneToMany(mappedBy = "event", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC, id ASC")
    private List<EventPackage> packages = new ArrayList<>();

    @OneToMany(mappedBy = "event")
    private List<VirtualStop> virtualStops = new ArrayList<>();
}
