package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.CertificateResponse;
import com.imece.service.CertificateService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// The volunteer's own certificates. /api/volunteer/** checks the role; the query keeps the
// list to the user from the token.
@RestController
@RequestMapping("/api/volunteer/certificates")
public class VolunteerCertificateController {

    private final CertificateService certificateService;

    public VolunteerCertificateController(CertificateService certificateService) {
        this.certificateService = certificateService;
    }

    @GetMapping
    public List<CertificateResponse> list(@AuthenticationPrincipal AuthenticatedUser me) {
        return certificateService.getMine(me.id());
    }
}
