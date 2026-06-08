package com.startup.social.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Zincir etkinliğin tek aşaması (ör. "Halısaha maçı" → "Maç çıkışı kafe").
 * Sırası sortOrder ile; transfer aşamalar arası geçiş notu (opsiyonel).
 */
@Entity
@Table(name = "event_stages")
@Getter
@Setter
@NoArgsConstructor
public class EventStage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @Column(nullable = false)
    private String title;

    @Column
    private String venue;

    @Column(length = 500)
    private String note;

    @Column
    private String transfer;

    @Column(nullable = false)
    private LocalDateTime startTime;

    @Column
    private LocalDateTime endTime;

    @Column(nullable = false)
    private int sortOrder = 0;
}
