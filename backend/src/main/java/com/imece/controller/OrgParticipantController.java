package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.ParticipantResponse;
import com.imece.service.HourLogService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Shares the /api/org/projects prefix with OrgProjectController but answers from hour logs,
// so it lives next to it instead of pulling HourLogService into the project controller.
@RestController
@RequestMapping("/api/org/projects")
public class OrgParticipantController {

    private final HourLogService hourLogService;

    public OrgParticipantController(HourLogService hourLogService) {
        this.hourLogService = hourLogService;
    }

    @GetMapping("/{id}/participants")
    public List<ParticipantResponse> list(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id) {
        return hourLogService.getParticipants(me.id(), id);
    }
}
