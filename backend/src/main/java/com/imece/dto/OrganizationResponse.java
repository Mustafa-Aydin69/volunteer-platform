package com.imece.dto;

import com.imece.entity.Organization;
import com.imece.entity.User;
import com.imece.entity.enums.OrganizationStatus;

import java.time.LocalDateTime;

// Admin view of an organization. The contact fields come from the owning user account,
// flattened so the admin panel does not need a nested object for three values.
public record OrganizationResponse(
        Long id,
        String name,
        String description,
        OrganizationStatus status,
        String rejectionReason,
        LocalDateTime createdAt,
        String contactName,
        String contactEmail,
        String city
) {

    public static OrganizationResponse from(Organization organization) {
        User user = organization.getUser();
        return new OrganizationResponse(
                organization.getId(),
                organization.getName(),
                organization.getDescription(),
                organization.getStatus(),
                organization.getRejectionReason(),
                organization.getCreatedAt(),
                user.getFullName(),
                user.getEmail(),
                user.getCity()
        );
    }
}
