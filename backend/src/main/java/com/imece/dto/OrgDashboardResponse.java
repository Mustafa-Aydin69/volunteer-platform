package com.imece.dto;

import java.math.BigDecimal;

// Numbers on the organization's summary screen. approvedApplications counts seats, not
// people: a volunteer approved in two projects is counted twice. pendingApplications and
// pendingHourLogs are the organization's to-do list.
public record OrgDashboardResponse(
        long draftProjects,
        long publishedProjects,
        long cancelledProjects,
        long pendingApplications,
        long approvedApplications,
        long pendingHourLogs,
        BigDecimal approvedHours,
        long certificatesIssued
) {
}
