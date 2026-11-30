package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.HourLogResponse;
import com.imece.dto.RejectRequest;
import com.imece.entity.enums.HourLogStatus;
import com.imece.service.HourLogService;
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

// Hour logs on the organization's projects. /api/org/** checks the role; the queries check
// ownership through the log's application and project.
@RestController
@RequestMapping("/api/org/hours")
public class OrgHourController {

    private final HourLogService hourLogService;

    public OrgHourController(HourLogService hourLogService) {
        this.hourLogService = hourLogService;
    }

    // ?projectId=5&status=PENDING, both optional. An unknown status name is a 400.
    @GetMapping
    public List<HourLogResponse> list(@AuthenticationPrincipal AuthenticatedUser me,
                                      @RequestParam(required = false) Long projectId,
                                      @RequestParam(required = false) HourLogStatus status) {
        return hourLogService.getForOrganization(me.id(), projectId, status);
    }

    @PatchMapping("/{id}/approve")
    public HourLogResponse approve(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id) {
        return hourLogService.approve(me.id(), id);
    }

    // The body is optional: rejecting without a reason is allowed.
    @PatchMapping("/{id}/reject")
    public HourLogResponse reject(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id,
                                  @Valid @RequestBody(required = false) RejectRequest request) {
        return hourLogService.reject(me.id(), id, request);
    }
}
