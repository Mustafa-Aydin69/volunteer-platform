package com.imece.event;

import java.time.LocalDate;

// Published when an organization approves or rejects an application. rejectionReason is null
// for approvals and for rejections without a reason.
public record ApplicationDecidedEvent(
        Long volunteerId,
        String volunteerEmail,
        String volunteerName,
        String organizationName,
        String projectTitle,
        LocalDate projectStartDate,
        boolean approved,
        String rejectionReason
) {
}
