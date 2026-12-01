package com.imece.event;

import java.time.LocalDate;
import java.util.List;

// Published when an organization cancels a project. Unlike the other events it has several
// recipients: every volunteer whose application was still pending or approved.
public record ProjectCancelledEvent(
        String projectTitle,
        String organizationName,
        LocalDate projectStartDate,
        List<Recipient> recipients
) {

    public record Recipient(Long userId, String email, String name) {
    }
}
