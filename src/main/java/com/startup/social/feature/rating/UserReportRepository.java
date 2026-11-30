package com.startup.social.feature.rating;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserReportRepository extends JpaRepository<UserReport, Long> {

    List<UserReport> findAllByStatusInOrderByCreatedAtAsc(List<UserReport.Status> statuses);

    long countByReported_IdAndStatusNot(Long reportedId, UserReport.Status status);
}
