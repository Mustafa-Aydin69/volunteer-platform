package com.imece.repository;

import com.imece.entity.Application;
import com.imece.entity.enums.ApplicationStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {

    long countByProjectIdAndStatus(Long projectId, ApplicationStatus status);

    // Any status counts, withdrawn and rejected included: those rows still reference the
    // project, and the volunteer's history must not lose them.
    boolean existsByProjectId(Long projectId);

    // At most one row per (project, volunteer) thanks to the unique constraint, so Optional
    // is safe. Used when applying: the existing row decides between 409 and reusing it.
    Optional<Application> findByProjectIdAndVolunteerId(Long projectId, Long volunteerId);

    // The volunteer's history, newest first. Everything ApplicationResponse reads is loaded
    // in the same query, so the list costs one select whatever its size.
    @EntityGraph(attributePaths = {"project", "project.organization", "volunteer"})
    List<Application> findAllByVolunteerIdOrderByAppliedAtDesc(Long volunteerId);

    // Ownership is part of the query: another volunteer's application is "not found".
    @EntityGraph(attributePaths = {"project", "project.organization", "volunteer"})
    Optional<Application> findByIdAndVolunteerId(Long id, Long volunteerId);

    // An application to one of the organization's projects; anything else is "not found".
    @EntityGraph(attributePaths = {"project", "project.organization", "volunteer"})
    Optional<Application> findByIdAndProjectOrganizationUserId(Long id, Long userId);

    // A project's participants: its applications in one status (APPROVED for the participant
    // list), with the volunteer loaded in the same query. Sorted by name for a stable roster.
    @EntityGraph(attributePaths = {"volunteer"})
    List<Application> findAllByProjectIdAndStatusOrderByVolunteerFullNameAsc(Long projectId,
                                                                            ApplicationStatus status);

    // Applicants still waiting or accepted when a project is cancelled; they get the notice.
    // The volunteer is loaded in the same query because the mail needs name and e-mail.
    @EntityGraph(attributePaths = {"volunteer"})
    List<Application> findAllByProjectIdAndStatusIn(Long projectId, Collection<ApplicationStatus> statuses);

    // Applications to the organization's own projects, oldest first so the queue is handled
    // in arrival order. Ownership walks project.organization.user, so another organization's
    // project id simply matches nothing. A null filter switches its condition off.
    @EntityGraph(attributePaths = {"project", "project.organization", "volunteer"})
    @Query("""
            select a from Application a
            where a.project.organization.user.id = :userId
              and (:projectId is null or a.project.id = :projectId)
              and (:status is null or a.status = :status)
            order by a.appliedAt asc, a.id asc
            """)
    List<Application> findForOrganization(@Param("userId") Long userId,
                                          @Param("projectId") Long projectId,
                                          @Param("status") ApplicationStatus status);

    // One grouped query for a whole project list, instead of one count per project (N+1).
    // Projects with no matching application are simply missing from the result.
    @Query("""
            select a.project.id as projectId, count(a) as total
            from Application a
            where a.project.id in :projectIds and a.status = :status
            group by a.project.id
            """)
    List<ProjectCount> countByProjectIds(@Param("projectIds") Collection<Long> projectIds,
                                         @Param("status") ApplicationStatus status);

    // Interface projection: Spring fills it from the "as" aliases in the query above.
    interface ProjectCount {
        Long getProjectId();

        long getTotal();
    }
}
