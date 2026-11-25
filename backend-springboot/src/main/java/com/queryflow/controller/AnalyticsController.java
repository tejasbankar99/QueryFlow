package com.queryflow.controller;

import com.queryflow.dto.AnalyticsDTOs.DashboardAnalytics;
import com.queryflow.service.AnalyticsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {
    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping
    public DashboardAnalytics getAnalytics() {
        return analyticsService.getDashboardAnalytics();
    }
}
