package com.imece.repository;

import com.imece.entity.HourLog;
import com.imece.entity.enums.HourLogStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface HourLogRepository extends JpaRepository<HourLog, Long> {

    // "ApplicationVolunteerId" walks hourLog.application.volunteer.id, so only the caller's
    // own logs are returned. The graph loads everything HourLogResponse reads in one query.
    @EntityGraph(attributePaths = {"application", "application.project",
            "application.project.organization", "application.volunteer"})
    List<HourLog> findAllByApplicationVolunteerIdOrderByWorkDateDescIdDesc(Long volunteerId);

    // Ownership is part of the lookup: another volunteer's log is simply "not found".
    @EntityGraph(attributePaths = {"application", "application.project",
            "application.project.organization", "application.volunteer"})
    Optional<HourLog> findByIdAndApplicationVolunteerId(Long id, Long volunteerId);

    // Logs on the organization's own projects. A null filter switches its condition off, as in
    // ApplicationRepository.findForOrganization. Oldest first: the queue is worked from the top.
    @EntityGraph(attributePaths = {"application", "application.project",
            "application.project.organization", "application.volunteer"})
    @Query("""
            select h from HourLog h
            where h.application.project.organization.user.id = :userId
              and (:projectId is null or h.application.project.id = :projectId)
              and (:status is null or h.status = :status)
            order by h.workDate asc, h.id asc
            """)
    List<HourLog> findForOrganization(@Param("userId") Long userId,
                                      @Param("projectId") Long projectId,
                                      @Param("status") HourLogStatus status);

    // Ownership walks log, application, project, organization, user: another organization's
    // log is simply "not found".
    @EntityGraph(attributePaths = {"application", "application.project",
            "application.project.organization", "application.volunteer"})
    Optional<HourLog> findByIdAndApplicationProjectOrganizationUserId(Long id, Long userId);

    // Certificate rule: no certificate while any log of the application awaits a decision.
    boolean existsByApplicationIdAndStatus(Long applicationId, HourLogStatus status);

    // Total of one application's logs in one status. sum over no rows is null; the caller
    // treats that as 0.
    @Query("""
            select sum(h.hours) from HourLog h
            where h.application.id = :applicationId and h.status = :status
            """)
    BigDecimal sumHours(@Param("applicationId") Long applicationId, @Param("status") HourLogStatus status);

    // Platform-wide total in one status. Deactivated users' hours stay in: the work was done.
    // Null when there are no logs; the caller treats that as 0.
    @Query("select sum(h.hours) from HourLog h where h.status = :status")
    BigDecimal sumAllHours(@Param("status") HourLogStatus status);

    // One volunteer's total in one status, across all their applications. Null when none.
    @Query("""
            select sum(h.hours) from HourLog h
            where h.application.volunteer.id = :volunteerId and h.status = :status
            """)
    BigDecimal sumVolunteerHours(@Param("volunteerId") Long volunteerId, @Param("status") HourLogStatus status);

    // Organization dashboard: logs on the caller's projects, as a count and as an hour total.
    long countByApplicationProjectOrganizationUserIdAndStatus(Long userId, HourLogStatus status);

    @Query("""
            select sum(h.hours) from HourLog h
            where h.application.project.organization.user.id = :userId and h.status = :status
            """)
    BigDecimal sumOrganizationHours(@Param("userId") Long userId, @Param("status") HourLogStatus status);

    // Approved and pending totals for every application of a project, in one grouped query
    // instead of two sums per participant (N+1). "case ... end" without else yields null for
    // the other statuses, and sum skips nulls. An application with no logs is missing from
    // the result, and a total with no matching logs comes back null; the caller reads both as 0.
    @Query("""
            select h.application.id as applicationId,
                   sum(case when h.status = :approved then h.hours end) as approvedHours,
                   sum(case when h.status = :pending then h.hours end) as pendingHours
            from HourLog h
            where h.application.project.id = :projectId
            group by h.application.id
            """)
    List<ApplicationHours> sumHoursByApplication(@Param("projectId") Long projectId,
                                                 @Param("approved") HourLogStatus approved,
                                                 @Param("pending") HourLogStatus pending);

    // Interface projection: Spring fills it from the "as" aliases in the query above.
    interface ApplicationHours {
        Long getApplicationId();

        BigDecimal getApprovedHours();

        BigDecimal getPendingHours();
    }

    // Hours already claimed for one day of one application, for the daily cap. The caller
    // passes the statuses that count (rejected logs do not). excludeId leaves out the log
    // being edited so its old value is not counted twice; null on create. coalesce turns
    // "no rows" into 0 instead of null.
    @Query("""
            select coalesce(sum(h.hours), 0) from HourLog h
            where h.application.id = :applicationId
              and h.workDate = :workDate
              and h.status in :statuses
              and (:excludeId is null or h.id <> :excludeId)
            """)
    BigDecimal sumHoursForDay(@Param("applicationId") Long applicationId,
                              @Param("workDate") LocalDate workDate,
                              @Param("statuses") Collection<HourLogStatus> statuses,
                              @Param("excludeId") Long excludeId);
}
