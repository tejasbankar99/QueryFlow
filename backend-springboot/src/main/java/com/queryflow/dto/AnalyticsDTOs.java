package com.queryflow.dto;

import java.util.Map;

public class AnalyticsDTOs {
    public record DashboardAnalytics(
            long totalTickets,
            long openTickets,
            long inProgressTickets,
            long escalatedTickets,
            long resolvedTickets,
            long slaBreachedTickets,
            double slaComplianceRate,
            double avgResolutionHours,
            Map<String, Long> byCategory,
            Map<String, Long> byPriority,
            Map<String, Long> byStatus
    ) {}
}
