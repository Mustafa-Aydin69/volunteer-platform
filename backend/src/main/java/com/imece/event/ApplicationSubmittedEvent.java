package com.imece.event;

// Published when a volunteer applies or reopens a withdrawn application. Both sides get a
// mail, so both recipients travel with the event as plain values.
public record ApplicationSubmittedEvent(
        Long volunteerId,
        String volunteerEmail,
        String volunteerName,
        Long organizationUserId,
        String organizationEmail,
        String organizationContactName,
        String organizationName,
        String projectTitle
) {
}
