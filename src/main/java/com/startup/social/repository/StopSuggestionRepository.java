package com.startup.social.repository;

import com.startup.social.entity.StopSuggestion;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StopSuggestionRepository extends JpaRepository<StopSuggestion, Long> {
}
