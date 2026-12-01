package com.imece.event;

import java.math.BigDecimal;

// Published when an organization issues a certificate. url is the public verification page,
// the same address the QR code on the certificate encodes.
public record CertificateIssuedEvent(
        Long volunteerId,
        String volunteerEmail,
        String volunteerName,
        String organizationName,
        String projectTitle,
        BigDecimal totalHours,
        String code,
        String url
) {
}
