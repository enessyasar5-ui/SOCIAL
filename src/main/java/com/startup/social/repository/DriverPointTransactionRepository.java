package com.startup.social.repository;

import com.startup.social.entity.DriverPointTransaction;
import com.startup.social.entity.DriverPointTransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;

public interface DriverPointTransactionRepository extends JpaRepository<DriverPointTransaction, Long> {
    boolean existsByRideRequestIdAndType(Long rideRequestId, DriverPointTransactionType type);

    @Transactional
    void deleteAllByRideRequestIdIn(Collection<Long> rideRequestIds);

    @Transactional
    void deleteAllByDriverProfile_IdIn(Collection<Long> driverProfileIds);
}
