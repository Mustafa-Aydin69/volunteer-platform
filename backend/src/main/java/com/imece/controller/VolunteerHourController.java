package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.HourLogRequest;
import com.imece.dto.HourLogResponse;
import com.imece.service.HourLogService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// The volunteer's own hour logs. /api/volunteer/** checks the role; the service checks that
// the application belongs to the user from the token.
@RestController
@RequestMapping("/api/volunteer/hours")
public class VolunteerHourController {

    private final HourLogService hourLogService;

    public VolunteerHourController(HourLogService hourLogService) {
        this.hourLogService = hourLogService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public HourLogResponse create(@AuthenticationPrincipal AuthenticatedUser me,
                                  @Valid @RequestBody HourLogRequest request) {
        return hourLogService.create(me.id(), request);
    }
}
