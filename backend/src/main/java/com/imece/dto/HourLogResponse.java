package com.imece.dto;

import com.imece.entity.Application;
import com.imece.entity.HourLog;
import com.imece.entity.Project;
import com.imece.entity.User;
import com.imece.entity.enums.HourLogStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

// One shape for both sides, as with applications: the volunteer sees which project the hours
// belong to, the organization also sees who logged them.
public record HourLogResponse(
        Long id,
        Long applicationId,
        Long projectId,
        String projectTitle,
        String organizationName,
        Long volunteerId,
        String volunteerName,
        String volunteerEmail,
        LocalDate workDate,
        BigDecimal hours,
        String note,
        HourLogStatus status,
        String rejectionReason,
        LocalDateTime createdAt,
        LocalDateTime decidedAt
) {

    // Callers must load application, its project, the project's organization and the
    // volunteer in the same query; otherwise every row triggers extra selects.
    public static HourLogResponse from(HourLog log) {
        Application application = log.getApplication();
        Project project = application.getProject();
        User volunteer = application.getVolunteer();
        return new HourLogResponse(
                log.getId(),
                application.getId(),
                project.getId(),
                project.getTitle(),
                project.getOrganization().getName(),
                volunteer.getId(),
                volunteer.getFullName(),
                volunteer.getEmail(),
                log.getWorkDate(),
                log.getHours(),
                log.getNote(),
                log.getStatus(),
                log.getRejectionReason(),
                log.getCreatedAt(),
                log.getDecidedAt()
        );
    }
}
