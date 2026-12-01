package com.imece.dto;

import com.imece.entity.Application;
import com.imece.entity.Certificate;
import com.imece.entity.Project;
import com.imece.entity.User;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

// Same shape for the organization that issues it and the volunteer who owns it. The url is
// the public verification page, the same address the QR code encodes.
public record CertificateResponse(
        Long id,
        String code,
        BigDecimal totalHours,
        LocalDateTime issuedAt,
        String url,
        Long applicationId,
        Long projectId,
        String projectTitle,
        String organizationName,
        LocalDate projectStartDate,
        LocalDate projectEndDate,
        Long volunteerId,
        String volunteerName
) {

    // Callers must load application, project, project.organization and volunteer together
    // with the certificate; otherwise every row triggers extra selects.
    public static CertificateResponse from(Certificate certificate, String publicBaseUrl) {
        Application application = certificate.getApplication();
        Project project = application.getProject();
        User volunteer = application.getVolunteer();
        return new CertificateResponse(
                certificate.getId(),
                certificate.getCode(),
                certificate.getTotalHours(),
                certificate.getIssuedAt(),
                publicBaseUrl + "/certificates/" + certificate.getCode(),
                application.getId(),
                project.getId(),
                project.getTitle(),
                project.getOrganization().getName(),
                project.getStartDate(),
                project.getEndDate(),
                volunteer.getId(),
                volunteer.getFullName()
        );
    }
}
