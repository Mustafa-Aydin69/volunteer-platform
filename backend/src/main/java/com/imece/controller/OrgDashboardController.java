package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.OrgDashboardResponse;
import com.imece.service.DashboardService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// The organization's summary screen. /api/org/** checks the role; the numbers are computed
// for the organization of the user from the token.
@RestController
@RequestMapping("/api/org/dashboard")
public class OrgDashboardController {

    private final DashboardService dashboardService;

    public OrgDashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public OrgDashboardResponse get(@AuthenticationPrincipal AuthenticatedUser me) {
        return dashboardService.organization(me.id());
    }
}
