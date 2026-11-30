package com.imece.controller;

import com.imece.dto.ProjectResponse;
import com.imece.service.ProjectService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Public read side, open without a token (GET /api/projects/** in SecurityConfig).
// Organizations manage their own projects through /api/org/projects.
@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    // ?category=1&city=İstanbul&q=sahil, every parameter optional.
    @GetMapping
    public List<ProjectResponse> list(@RequestParam(required = false) Long category,
                                      @RequestParam(required = false) String city,
                                      @RequestParam(required = false) String q) {
        return projectService.getPublished(category, city, q);
    }

    @GetMapping("/{id}")
    public ProjectResponse get(@PathVariable Long id) {
        return projectService.getPublishedProject(id);
    }
}
