package com.queryflow.service;

import com.queryflow.entity.*;
import com.queryflow.repository.AiSuggestionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Service
public class AiBridgeService {
    private static final Logger log = LoggerFactory.getLogger(AiBridgeService.class);
    private final RestTemplate restTemplate = new RestTemplate();
    private final AiSuggestionRepository aiSuggestionRepository;
    private final String aiServiceUrl;

    public AiBridgeService(
            AiSuggestionRepository aiSuggestionRepository,
            @Value("${app.ai-service.url}") String aiServiceUrl
    ) {
        this.aiSuggestionRepository = aiSuggestionRepository;
        this.aiServiceUrl = aiServiceUrl;
    }

    public AiSuggestion analyzeTicket(Ticket ticket) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            Map<String, Object> body = Map.of(
                    "ticketId", ticket.getId(),
                    "ticketNumber", ticket.getTicketNumber(),
                    "title", ticket.getTitle(),
                    "description", ticket.getDescription(),
                    "customerName", ticket.getCustomer().getName()
            );
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    aiServiceUrl + "/api/ai/analyze",
                    HttpMethod.POST,
                    entity,
                    new ParameterizedTypeReference<>() {}
            );

            Map<String, Object> data = response.getBody();
            if (data != null) {
                AiSuggestion suggestion = new AiSuggestion();
                suggestion.setTicket(ticket);
                suggestion.setSuggestedCategory(parseCategory((String) data.get("suggestedCategory")));
                suggestion.setSuggestedPriority(parsePriority((String) data.get("suggestedPriority")));
                suggestion.setSummary(String.valueOf(data.getOrDefault("summary", ticket.getTitle())));
                suggestion.setSuggestedReply(String.valueOf(data.getOrDefault("suggestedReply", "")));
                Object conf = data.get("confidenceScore");
                suggestion.setConfidenceScore(conf instanceof Number n ? n.doubleValue() : 0.85);
                suggestion.setProvider(String.valueOf(data.getOrDefault("provider", "mock")));
                suggestion.setAppliedByAgent(false);
                return aiSuggestionRepository.save(suggestion);
            }
        } catch (Exception ex) {
            log.warn("AI service unavailable for ticket {}: {}", ticket.getTicketNumber(), ex.getMessage());
        }
        return null;
    }

    public void emitRealtimeEvent(String eventName, Map<String, Object> payload) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            Map<String, Object> body = Map.of("event", eventName, "payload", payload);
            restTemplate.postForEntity(aiServiceUrl + "/api/events/emit", new HttpEntity<>(body, headers), Map.class);
        } catch (Exception ex) {
            log.debug("Realtime emit skipped ({}): {}", eventName, ex.getMessage());
        }
    }

    private TicketCategory parseCategory(String value) {
        try {
            return TicketCategory.valueOf(value.toUpperCase());
        } catch (Exception e) {
            return TicketCategory.GENERAL;
        }
    }

    private TicketPriority parsePriority(String value) {
        try {
            return TicketPriority.valueOf(value.toUpperCase());
        } catch (Exception e) {
            return TicketPriority.MEDIUM;
        }
    }
}
