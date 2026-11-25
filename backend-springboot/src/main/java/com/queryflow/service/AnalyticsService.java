package com.queryflow.service;

import com.queryflow.dto.AnalyticsDTOs.DashboardAnalytics;
import com.queryflow.entity.*;
import com.queryflow.repository.TicketRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AnalyticsService {
    private final TicketRepository ticketRepository;

    public AnalyticsService(TicketRepository ticketRepository) {
        this.ticketRepository = ticketRepository;
    }

    @Transactional(readOnly = true)
    public DashboardAnalytics getDashboardAnalytics() {
        List<Ticket> all = ticketRepository.findAll();
        long total = all.size();
        long open = all.stream().filter(t -> t.getStatus() == TicketStatus.OPEN).count();
        long inProgress = all.stream().filter(t -> t.getStatus() == TicketStatus.IN_PROGRESS || t.getStatus() == TicketStatus.WAITING_ON_CUSTOMER).count();
        long escalated = all.stream().filter(t -> t.getStatus() == TicketStatus.ESCALATED).count();
        long resolved = all.stream().filter(t -> t.getStatus() == TicketStatus.RESOLVED || t.getStatus() == TicketStatus.CLOSED).count();
        long breached = all.stream().filter(Ticket::isSlaBreached).count();

        double compliance = total == 0 ? 100.0 : Math.round(((double) (total - breached) / total) * 1000.0) / 10.0;

        double avgHours = all.stream()
                .filter(t -> t.getResolvedAt() != null && t.getCreatedAt() != null)
                .mapToDouble(t -> Duration.between(t.getCreatedAt(), t.getResolvedAt()).toMinutes() / 60.0)
                .average()
                .orElse(0.0);
        avgHours = Math.round(avgHours * 10.0) / 10.0;

        Map<String, Long> byCategory = new LinkedHashMap<>();
        for (TicketCategory cat : TicketCategory.values()) {
            byCategory.put(cat.name(), all.stream().filter(t -> t.getCategory() == cat).count());
        }

        Map<String, Long> byPriority = new LinkedHashMap<>();
        for (TicketPriority p : TicketPriority.values()) {
            byPriority.put(p.name(), all.stream().filter(t -> t.getPriority() == p).count());
        }

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (TicketStatus s : TicketStatus.values()) {
            byStatus.put(s.name(), all.stream().filter(t -> t.getStatus() == s).count());
        }

        return new DashboardAnalytics(
                total, open, inProgress, escalated, resolved, breached,
                compliance, avgHours, byCategory, byPriority, byStatus
        );
    }
}
