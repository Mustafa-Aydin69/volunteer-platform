package com.imece.service;

import com.imece.dto.AdminDashboardResponse;
import com.imece.dto.OrgDashboardResponse;
import com.imece.dto.StatsResponse;
import com.imece.dto.VolunteerDashboardResponse;
import com.imece.entity.enums.ApplicationStatus;
import com.imece.entity.enums.HourLogStatus;
import com.imece.entity.enums.OrganizationStatus;
import com.imece.entity.enums.ProjectStatus;
import com.imece.entity.enums.Role;
import com.imece.repository.ApplicationRepository;
import com.imece.repository.CertificateRepository;
import com.imece.repository.HourLogRepository;
import com.imece.repository.OrganizationRepository;
import com.imece.repository.ProjectRepository;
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
    private final ApplicationRepository applicationRepository;
    private final CertificateRepository certificateRepository;
    private final ProjectRepository projectRepository;

    public DashboardService(UserRepository userRepository,
                            OrganizationRepository organizationRepository,
                            HourLogRepository hourLogRepository,
                            ApplicationRepository applicationRepository,
                            CertificateRepository certificateRepository,
                            ProjectRepository projectRepository) {
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
        this.hourLogRepository = hourLogRepository;
        this.applicationRepository = applicationRepository;
        this.certificateRepository = certificateRepository;
        this.projectRepository = projectRepository;
    }

    @Transactional(readOnly = true)
    public StatsResponse publicStats() {
        return new StatsResponse(
                userRepository.countByRoleAndEnabledTrue(Role.VOLUNTEER),
                organizationRepository.countByStatusAndUserEnabledTrue(OrganizationStatus.APPROVED),
                orZero(hourLogRepository.sumAllHours(HourLogStatus.APPROVED)));
    }

    // Every number is filtered by the user id from the token, so a volunteer only sees their own.
    @Transactional(readOnly = true)
    public VolunteerDashboardResponse volunteer(Long userId) {
        return new VolunteerDashboardResponse(
                applicationRepository.countByVolunteerIdAndStatus(userId, ApplicationStatus.PENDING),
                applicationRepository.countByVolunteerIdAndStatus(userId, ApplicationStatus.APPROVED),
                orZero(hourLogRepository.sumVolunteerHours(userId, HourLogStatus.APPROVED)),
                orZero(hourLogRepository.sumVolunteerHours(userId, HourLogStatus.PENDING)),
                certificateRepository.countByApplicationVolunteerId(userId));
    }

    // Ownership walks project.organization.user, so only the caller's projects are counted.
    @Transactional(readOnly = true)
    public OrgDashboardResponse organization(Long userId) {
        return new OrgDashboardResponse(
                projectRepository.countByOrganizationUserIdAndStatus(userId, ProjectStatus.DRAFT),
                projectRepository.countByOrganizationUserIdAndStatus(userId, ProjectStatus.PUBLISHED),
                projectRepository.countByOrganizationUserIdAndStatus(userId, ProjectStatus.CANCELLED),
                applicationRepository.countByProjectOrganizationUserIdAndStatus(userId, ApplicationStatus.PENDING),
                applicationRepository.countByProjectOrganizationUserIdAndStatus(userId, ApplicationStatus.APPROVED),
                hourLogRepository.countByApplicationProjectOrganizationUserIdAndStatus(userId, HourLogStatus.PENDING),
                orZero(hourLogRepository.sumOrganizationHours(userId, HourLogStatus.APPROVED)),
                certificateRepository.countByApplicationProjectOrganizationUserId(userId));
    }

    // Platform-wide. Pending organizations whose account was deactivated are left out: the
    // admin cannot act on them anyway.
    @Transactional(readOnly = true)
    public AdminDashboardResponse admin() {
        return new AdminDashboardResponse(
                userRepository.countByRoleAndEnabledTrue(Role.VOLUNTEER),
                userRepository.countByRoleAndEnabledTrue(Role.ORGANIZATION),
                organizationRepository.countByStatusAndUserEnabledTrue(OrganizationStatus.PENDING),
                userRepository.countByEnabledFalse(),
                projectRepository.countByStatus(ProjectStatus.PUBLISHED),
                orZero(hourLogRepository.sumAllHours(HourLogStatus.APPROVED)),
                certificateRepository.count());
    }

    // sum over no rows is null in SQL; the screens always show a number.
    private BigDecimal orZero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
