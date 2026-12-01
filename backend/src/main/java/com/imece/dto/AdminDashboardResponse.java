package com.imece.dto;

import java.math.BigDecimal;

// Numbers on the admin's summary screen. User counts cover active accounts only;
// disabledUsers shows the rest. pendingOrganizations is the admin's to-do list.
public record AdminDashboardResponse(
        long volunteerCount,
        long organizationCount,
        long pendingOrganizations,
        long disabledUsers,
        long publishedProjects,
        BigDecimal totalApprovedHours,
        long certificateCount
) {
}
