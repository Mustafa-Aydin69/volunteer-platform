package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.ProjectRequest;
import com.imece.dto.ProjectResponse;
import com.imece.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// The organization's own projects. The /api/org/** rule checks the role; the service checks
// ownership, using the user id taken from the token, never from the request.
@RestController
@RequestMapping("/api/org/projects")
public class OrgProjectController {

    private final ProjectService projectService;

    public OrgProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse create(@AuthenticationPrincipal AuthenticatedUser me,
                                  @Valid @RequestBody ProjectRequest request) {
        return projectService.create(me.id(), request);
    }
}
