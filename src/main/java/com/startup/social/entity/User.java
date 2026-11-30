package com.startup.social.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String phone;

    @Column(nullable = false)
    private String password;

    @Column
    private String role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContextType activeContext = ContextType.INDIVIDUAL;

    // Yolcu ev/iş kısayolları (sürücü commute'undan bağımsız; sürücü olmayan kullanıcılar için)
    @Column
    private String homeAddress;

    @Column
    private String homePlaceId;

    @Column
    private Double homeLatitude;

    @Column
    private Double homeLongitude;

    @Column
    private Double homeSnappedLatitude;

    @Column
    private Double homeSnappedLongitude;

    @Column
    private String workAddress;

    @Column
    private String workPlaceId;

    @Column
    private Double workLatitude;

    @Column
    private Double workLongitude;

    @Column
    private Double workSnappedLatitude;

    @Column
    private Double workSnappedLongitude;

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Reservation> reservations = new ArrayList<>();

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CompanyMembership> memberships = new ArrayList<>();

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private DriverProfile driverProfile;

    /** Acil durum kişisi (özellik: trip-safety). Acil butona basılınca bu numaraya konum linki gider. */
    @Column(length = 120)
    private String emergencyContactName;

    @Column(length = 30)
    private String emergencyContactPhone;

    /** Kaç kez onaylı yolculuğa gelmedi (özellik: no-show). 3 ve üstü: uyarı; eşleşmede alt sıra. */
    @Column
    private Integer noShowCount;

    /** Davet kodu (özellik: referral), ilk istekte üretilir. */
    @Column(length = 12, unique = true)
    private String inviteCode;

    /** Bu kullanıcıyı davet eden. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "referred_by_id")
    private User referredBy;

    /** Davet ödülü verildi mi (ilk gerçek yolculukta bir kez). */
    @Column
    private Boolean referralRewarded;

    /** Davet/kampanya gibi yollarla kazanılan Atla Puan (sürücü puan bakiyesinden ayrı). */
    @Column
    private Integer bonusPoints;

    @OneToMany(mappedBy = "driver")
    private List<RouteOffer> routeOffers = new ArrayList<>();

    @OneToMany(mappedBy = "passenger")
    private List<RideRequest> rideRequests = new ArrayList<>();
}
