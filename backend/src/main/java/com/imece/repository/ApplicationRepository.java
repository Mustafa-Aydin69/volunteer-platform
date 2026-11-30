package com.imece.repository;

import com.imece.entity.Application;
import com.imece.entity.enums.ApplicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface ApplicationRepository extends JpaRepository<Application, Long> {

    long countByProjectIdAndStatus(Long projectId, ApplicationStatus status);

    // Any status counts, withdrawn and rejected included: those rows still reference the
    // project, and the volunteer's history must not lose them.
    boolean existsByProjectId(Long projectId);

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
