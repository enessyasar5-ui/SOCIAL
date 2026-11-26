package com.startup.social.repository;

import com.startup.social.entity.VehicleProfile;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VehicleProfileRepository extends JpaRepository<VehicleProfile, Long> {

    /** Plaka baska bir surucunun aracinda kayitli mi (kendi aracini guncelleyen surucu haric). */
    @org.springframework.data.jpa.repository.Query("""
            select count(v) > 0 from VehicleProfile v
            where lower(v.plateNumber) = lower(:plate)
              and (:driverProfileId is null or v.driverProfile.id <> :driverProfileId)
            """)
    boolean plateTakenByOther(@org.springframework.data.repository.query.Param("plate") String plate,
                              @org.springframework.data.repository.query.Param("driverProfileId") Long driverProfileId);
}
