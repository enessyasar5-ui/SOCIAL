package com.startup.social.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "vehicle_profiles")
@Getter
@Setter
@NoArgsConstructor
public class VehicleProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "driver_profile_id", nullable = false, unique = true)
    private DriverProfile driverProfile;

    @Column(nullable = false, unique = true)
    private String plateNumber;

    @Column(nullable = false)
    private int seatCount;

    @Column(nullable = false)
    private String vehicleType;

    @Column
    private String brandModel;

    @Column
    private String color;

    @Column
    private String insurancePolicyNumber;
}
