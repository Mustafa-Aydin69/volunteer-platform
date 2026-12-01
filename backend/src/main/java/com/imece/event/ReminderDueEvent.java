package com.imece.event;

import java.time.LocalDate;

// Published by the reminder job for each approved volunteer of a project starting tomorrow.
// City and address are included because the reminder tells the volunteer where to go.
public record ReminderDueEvent(
        Long volunteerId,
        String volunteerEmail,
        String volunteerName,
        String organizationName,
        String projectTitle,
        LocalDate projectStartDate,
        String projectCity,
        String projectAddress
) {
}
