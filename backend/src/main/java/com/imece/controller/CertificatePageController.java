package com.imece.controller;

import com.imece.dto.CertificateResponse;
import com.imece.service.CertificateService;
import com.imece.service.QrCodeService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.Optional;

// The embedded interface: an HTML page rendered by Thymeleaf, not JSON. @Controller (not
// @RestController) makes the returned string a template name. The address is outside /api and
// public in SecurityConfig, so anyone scanning the QR code can verify the certificate.
@Controller
public class CertificatePageController {

    private final CertificateService certificateService;
    private final QrCodeService qrCodeService;

    public CertificatePageController(CertificateService certificateService, QrCodeService qrCodeService) {
        this.certificateService = certificateService;
        this.qrCodeService = qrCodeService;
    }

    @GetMapping("/certificates/{code}")
    public String show(@PathVariable String code, Model model, HttpServletResponse response) {
        Optional<CertificateResponse> certificate = certificateService.findByCode(code);
        if (certificate.isEmpty()) {
            // Still a real 404 for browsers and crawlers, but with a readable page.
            response.setStatus(HttpStatus.NOT_FOUND.value());
            model.addAttribute("code", code);
            return "certificate-not-found";
        }
        model.addAttribute("certificate", certificate.get());
        // The QR encodes the page's own public address, so a printed copy leads back here.
        model.addAttribute("qrCode", qrCodeService.toPngDataUri(certificate.get().url()));
        return "certificate";
    }
}
