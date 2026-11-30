package com.imece.dto;

import com.imece.entity.Project;
import com.imece.entity.enums.ProjectStatus;

import java.time.LocalDate;

// One shape for lists and detail. approvedCount, remainingQuota and completed are not
// stored in the database; they are derived here so they can never go out of sync.
public record ProjectResponse(
        Long id,
        String title,
        String description,
        Long categoryId,
        String categoryName,
        Long organizationId,
        String organizationName,
        String city,
        String address,
        LocalDate startDate,
        LocalDate endDate,
        int quota,
        long approvedCount,
        long remainingQuota,
        ProjectStatus status,
        boolean completed
) {

    // "today" is passed in so every project in one response is judged against the same date
    // and time zone, chosen by the service.
    public static ProjectResponse from(Project project, long approvedCount, LocalDate today) {
        return new ProjectResponse(
                project.getId(),
                project.getTitle(),
                project.getDescription(),
                project.getCategory().getId(),
                project.getCategory().getName(),
                project.getOrganization().getId(),
                project.getOrganization().getName(),
                project.getCity(),
                project.getAddress(),
                project.getStartDate(),
                project.getEndDate(),
                project.getQuota(),
                approvedCount,
                Math.max(0, project.getQuota() - approvedCount),
                project.getStatus(),
                project.getEndDate().isBefore(today)
        );
    }
}
