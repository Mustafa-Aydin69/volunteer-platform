package com.imece.dto;

import java.math.BigDecimal;

// The three numbers on the public home page.
public record StatsResponse(
        long volunteerCount,
        long organizationCount,
        BigDecimal totalApprovedHours
) {
}
