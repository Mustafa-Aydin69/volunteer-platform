package com.imece.dto;

import com.imece.entity.Application;
import com.imece.entity.Project;
import com.imece.entity.User;
import com.imece.entity.enums.ApplicationStatus;
import com.imece.entity.enums.ProjectStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

// One shape for both sides. The volunteer sees a project summary next to each application;
// the organization additionally needs the volunteer's contact fields. A volunteer only ever
// receives their own applications, so the volunteer fields reveal nothing new to them.
public record ApplicationResponse(
        Long id,
        ApplicationStatus status,
        String motivation,
        String rejectionReason,
        LocalDateTime appliedAt,
        LocalDateTime decidedAt,
        Long projectId,
        String projectTitle,
        String organizationName,
        String projectCity,
        LocalDate projectStartDate,
        LocalDate projectEndDate,
        ProjectStatus projectStatus,
        boolean projectCompleted,
        Long volunteerId,
        String volunteerName,
        String volunteerEmail,
        String volunteerCity
) {

    // Callers must load project, project.organization and volunteer in the same query;
    // otherwise every row triggers extra selects.
    public static ApplicationResponse from(Application application, LocalDate today) {
        Project project = application.getProject();
        User volunteer = application.getVolunteer();
        return new ApplicationResponse(
                application.getId(),
                application.getStatus(),
                application.getMotivation(),
                application.getRejectionReason(),
                application.getAppliedAt(),
                application.getDecidedAt(),
                project.getId(),
                project.getTitle(),
                project.getOrganization().getName(),
                project.getCity(),
                project.getStartDate(),
                project.getEndDate(),
                project.getStatus(),
                project.getEndDate().isBefore(today),
                volunteer.getId(),
                volunteer.getFullName(),
                volunteer.getEmail(),
                volunteer.getCity()
        );
    }
}
