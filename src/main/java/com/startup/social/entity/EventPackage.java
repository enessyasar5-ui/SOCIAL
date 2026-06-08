package com.startup.social.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Etkinliğe özel rezervasyon paketi (ör. konsere "Sahne Önü", kafeye "Tek Kahve").
 * Fiyat paketin kendisinde; rezervasyon seçilen paketin fiyatını öder (USER_PAID ise).
 */
@Entity
@Table(name = "event_packages")
@Getter
@Setter
@NoArgsConstructor
public class EventPackage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @Column(nullable = false)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price = BigDecimal.ZERO;

    @Column(nullable = false)
    private boolean recommended = false;

    @Column(nullable = false)
    private int sortOrder = 0;
}
