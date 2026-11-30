package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.ProjectRequest;
import com.imece.dto.ProjectResponse;
import com.imece.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// The organization's own projects. The /api/org/** rule checks the role; the service checks
// ownership, using the user id taken from the token, never from the request.
@RestController
@RequestMapping("/api/org/projects")
public class OrgProjectController {

    private final ProjectService projectService;

    public OrgProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public List<ProjectResponse> list(@AuthenticationPrincipal AuthenticatedUser me) {
        return projectService.getMyProjects(me.id());
    }

    @GetMapping("/{id}")
    public ProjectResponse get(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id) {
        return projectService.getMyProject(me.id(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse create(@AuthenticationPrincipal AuthenticatedUser me,
                                  @Valid @RequestBody ProjectRequest request) {
        return projectService.create(me.id(), request);
    }

    @PutMapping("/{id}")
    public ProjectResponse update(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id,
                                  @Valid @RequestBody ProjectRequest request) {
        return projectService.update(me.id(), id, request);
    }

    @PatchMapping("/{id}/publish")
    public ProjectResponse publish(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id) {
        return projectService.publish(me.id(), id);
    }

    @PatchMapping("/{id}/cancel")
    public ProjectResponse cancel(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id) {
        return projectService.cancel(me.id(), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id) {
        projectService.delete(me.id(), id);
    }
}
