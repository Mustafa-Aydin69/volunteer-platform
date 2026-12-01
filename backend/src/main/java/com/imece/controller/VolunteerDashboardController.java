package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.VolunteerDashboardResponse;
import com.imece.service.DashboardService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// The volunteer's summary screen. /api/volunteer/** checks the role; the numbers are
// computed for the user from the token.
@RestController
@RequestMapping("/api/volunteer/dashboard")
public class VolunteerDashboardController {

    private final DashboardService dashboardService;

    public VolunteerDashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public VolunteerDashboardResponse get(@AuthenticationPrincipal AuthenticatedUser me) {
        return dashboardService.volunteer(me.id());
    }
}
