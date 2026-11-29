package com.imece.controller;

import com.imece.dto.OrganizationResponse;
import com.imece.dto.RejectRequest;
import com.imece.entity.enums.OrganizationStatus;
import com.imece.service.OrganizationService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Admin-only through the /api/admin/** rule in SecurityConfig.
@RestController
@RequestMapping("/api/admin/organizations")
public class AdminOrganizationController {

    private final OrganizationService organizationService;

    public AdminOrganizationController(OrganizationService organizationService) {
        this.organizationService = organizationService;
    }

    // Spring converts "PENDING" to the enum; an unknown value is answered with 400
    // by the type mismatch handler in GlobalExceptionHandler.
    @GetMapping
    public List<OrganizationResponse> list(@RequestParam(required = false) OrganizationStatus status) {
        return organizationService.getAll(status);
    }

    // PATCH, not PUT: only the status changes, the rest of the organization stays as it is.
    @PatchMapping("/{id}/approve")
    public OrganizationResponse approve(@PathVariable Long id) {
        return organizationService.approve(id);
    }

    // required = false: the reason is optional, so an empty body is a valid request.
    @PatchMapping("/{id}/reject")
    public OrganizationResponse reject(@PathVariable Long id,
                                       @Valid @RequestBody(required = false) RejectRequest request) {
        return organizationService.reject(id, request);
    }
}
