package com.imece.service;

import com.imece.dto.StatsResponse;
import com.imece.entity.enums.HourLogStatus;
import com.imece.entity.enums.OrganizationStatus;
import com.imece.entity.enums.Role;
import com.imece.repository.HourLogRepository;
import com.imece.repository.OrganizationRepository;
import com.imece.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

// Summary numbers for the home page and the three panels. Read-only and rule-free: every
// number is a count or a sum done by the database, so each screen costs a fixed handful of
// small queries however much data there is.
@Service
public class DashboardService {

    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final HourLogRepository hourLogRepository;

    public DashboardService(UserRepository userRepository,
                            OrganizationRepository organizationRepository,
                            HourLogRepository hourLogRepository) {
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
        this.hourLogRepository = hourLogRepository;
    }

    @Transactional(readOnly = true)
    public StatsResponse publicStats() {
        return new StatsResponse(
                userRepository.countByRoleAndEnabledTrue(Role.VOLUNTEER),
                organizationRepository.countByStatusAndUserEnabledTrue(OrganizationStatus.APPROVED),
                orZero(hourLogRepository.sumAllHours(HourLogStatus.APPROVED)));
    }

    // sum over no rows is null in SQL; the screens always show a number.
    private BigDecimal orZero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
