package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.CertificateResponse;
import com.imece.service.CertificateService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// A certificate is issued for one application, so the address sits under the application.
// It shares the /api/org/applications prefix with OrgApplicationController, as
// OrgParticipantController does with the project controller.
@RestController
@RequestMapping("/api/org/applications")
public class OrgCertificateController {

    private final CertificateService certificateService;

    public OrgCertificateController(CertificateService certificateService) {
        this.certificateService = certificateService;
    }

    @PostMapping("/{id}/certificate")
    @ResponseStatus(HttpStatus.CREATED)
    public CertificateResponse create(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable Long id) {
        return certificateService.create(me.id(), id);
    }
}
