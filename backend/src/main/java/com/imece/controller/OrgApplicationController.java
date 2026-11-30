package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.ApplicationResponse;
import com.imece.dto.RejectRequest;
import com.imece.entity.enums.ApplicationStatus;
import com.imece.service.ApplicationService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Applications to the organization's projects. /api/org/** checks the role; the queries
// check ownership through the project's organization.
@RestController
@RequestMapping("/api/org/applications")
public class OrgApplicationController {

    private final ApplicationService applicationService;

    public OrgApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    // ?projectId=5&status=PENDING, both optional. An unknown status name is a 400.
    @GetMapping
    public List<ApplicationResponse> list(@AuthenticationPrincipal AuthenticatedUser me,
                                          @RequestParam(required = false) Long projectId,
                                          @RequestParam(required = false) ApplicationStatus status) {
        return applicationService.getForOrganization(me.id(), projectId, status);
    }

    @PatchMapping("/{id}/approve")
    public ApplicationResponse approve(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id) {
        return applicationService.approve(me.id(), id);
    }

    // The body is optional: rejecting without a reason is allowed.
    @PatchMapping("/{id}/reject")
    public ApplicationResponse reject(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id,
                                      @Valid @RequestBody(required = false) RejectRequest request) {
        return applicationService.reject(me.id(), id, request);
    }
}
