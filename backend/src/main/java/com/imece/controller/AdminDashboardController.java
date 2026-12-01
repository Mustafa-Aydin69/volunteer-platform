package com.imece.controller;

import com.imece.dto.AdminDashboardResponse;
import com.imece.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Admin-only through the /api/admin/** rule in SecurityConfig. The numbers are platform-wide,
// so no user id is needed.
@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminDashboardController {

    private final DashboardService dashboardService;

    public AdminDashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public AdminDashboardResponse get() {
        return dashboardService.admin();
    }
}
