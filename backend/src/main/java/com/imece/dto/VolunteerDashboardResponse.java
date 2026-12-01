package com.imece.dto;

import java.math.BigDecimal;

// Numbers on the volunteer's summary screen. The lists behind them come from the existing
// /applications, /hours and /certificates endpoints.
public record VolunteerDashboardResponse(
        long pendingApplications,
        long approvedApplications,
        BigDecimal approvedHours,
        BigDecimal pendingHours,
        long certificateCount
) {
}
