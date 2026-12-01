package com.imece.controller;

import com.imece.dto.StatsResponse;
import com.imece.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Home page numbers. GET /api/stats is public in SecurityConfig, so visitors see them too.
@RestController
@RequestMapping("/api/stats")
public class StatsController {

    private final DashboardService dashboardService;

    public StatsController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public StatsResponse get() {
        return dashboardService.publicStats();
    }
}
