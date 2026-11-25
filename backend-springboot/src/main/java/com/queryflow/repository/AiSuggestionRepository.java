package com.queryflow.repository;

import com.queryflow.entity.AiSuggestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AiSuggestionRepository extends JpaRepository<AiSuggestion, Long> {
    Optional<AiSuggestion> findTopByTicketIdOrderByCreatedAtDesc(Long ticketId);
}
