package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.ApplicationRequest;
import com.imece.dto.ApplicationResponse;
import com.imece.service.ApplicationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// The volunteer's own applications. /api/volunteer/** is limited to the VOLUNTEER role, and
// the applicant is always the user from the token, never an id sent in the body.
@RestController
@RequestMapping("/api/volunteer/applications")
public class VolunteerApplicationController {

    private final ApplicationService applicationService;

    public VolunteerApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    // 201 for both a new row and a reopened withdrawn one: either way a pending
    // application now exists.
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationResponse apply(@AuthenticationPrincipal AuthenticatedUser me,
                                     @Valid @RequestBody ApplicationRequest request) {
        return applicationService.apply(me.id(), request);
    }

    @GetMapping
    public List<ApplicationResponse> list(@AuthenticationPrincipal AuthenticatedUser me) {
        return applicationService.getMine(me.id());
    }

    @PatchMapping("/{id}/withdraw")
    public ApplicationResponse withdraw(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id) {
        return applicationService.withdraw(me.id(), id);
    }
}
