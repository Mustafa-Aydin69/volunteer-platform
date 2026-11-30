package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.HourLogRequest;
import com.imece.dto.HourLogResponse;
import com.imece.service.HourLogService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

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

    @GetMapping
    public List<HourLogResponse> list(@AuthenticationPrincipal AuthenticatedUser me) {
        return hourLogService.getMine(me.id());
    }

    @PutMapping("/{id}")
    public HourLogResponse update(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id,
                                  @Valid @RequestBody HourLogRequest request) {
        return hourLogService.update(me.id(), id, request);
    }

    // 204: the log is gone, so there is nothing to send back.
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id) {
        hourLogService.delete(me.id(), id);
    }
}
