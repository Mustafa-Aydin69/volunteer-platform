package com.imece.dto;

import com.imece.entity.Application;
import com.imece.entity.User;

import java.math.BigDecimal;

// One approved volunteer of a project. Approved hours are what a certificate would count;
// pending hours show the organization how much is still waiting for its decision.
public record ParticipantResponse(
        Long applicationId,
        Long volunteerId,
        String volunteerName,
        String volunteerEmail,
        String volunteerCity,
        BigDecimal approvedHours,
        BigDecimal pendingHours
) {

    // The caller must load the volunteer with the application; totals are already 0 when
    // the volunteer has no logs.
    public static ParticipantResponse from(Application application, BigDecimal approvedHours,
                                           BigDecimal pendingHours) {
        User volunteer = application.getVolunteer();
        return new ParticipantResponse(
                application.getId(),
                volunteer.getId(),
                volunteer.getFullName(),
                volunteer.getEmail(),
                volunteer.getCity(),
                approvedHours,
                pendingHours
        );
    }
}
