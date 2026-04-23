package com.startup.social.repository;

import com.startup.social.entity.DriverPointTransaction;
import com.startup.social.entity.DriverPointTransactionType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;

public interface DriverPointTransactionRepository extends JpaRepository<DriverPointTransaction, Long> {
    boolean existsByRideRequestIdAndType(Long rideRequestId, DriverPointTransactionType type);

    void deleteAllByRideRequestIdIn(Collection<Long> rideRequestIds);
}
