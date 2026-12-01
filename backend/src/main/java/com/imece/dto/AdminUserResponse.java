package com.imece.dto;

import com.imece.entity.Organization;
import com.imece.entity.User;
import com.imece.entity.enums.OrganizationStatus;
import com.imece.entity.enums.Role;

import java.time.LocalDateTime;

// One row of the admin user list. Unlike UserResponse it shows the account state (enabled)
// and the registration date; organization fields are null for volunteers and the admin.
public record AdminUserResponse(
        Long id,
        String fullName,
        String email,
        Role role,
        String city,
        boolean enabled,
        LocalDateTime createdAt,
        String organizationName,
        OrganizationStatus organizationStatus
) {

    public static AdminUserResponse from(User user, Organization organization) {
        return new AdminUserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getCity(),
                user.isEnabled(),
                user.getCreatedAt(),
                organization == null ? null : organization.getName(),
                organization == null ? null : organization.getStatus()
        );
    }
}
