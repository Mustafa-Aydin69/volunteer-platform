package com.imece.repository;

import com.imece.entity.Project;
import com.imece.entity.enums.ProjectStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    // Guards category deletion. Counts every project, including drafts and cancelled ones,
    // because each of them still holds a foreign key to the category.
    boolean existsByCategoryId(Long categoryId);

    // Organization dashboard: the caller's own projects in one status.
    long countByOrganizationUserIdAndStatus(Long userId, ProjectStatus status);

    // Admin dashboard: platform-wide projects in one status.
    long countByStatus(ProjectStatus status);

    // "OrganizationUserId" walks project.organization.user.id, so the logged-in user's id from
    // the token is enough; no separate organization lookup is needed. Organization and category
    // are loaded in the same query because every response shows their names.
    @EntityGraph(attributePaths = {"organization", "category"})
    List<Project> findAllByOrganizationUserIdOrderByCreatedAtDesc(Long userId);

    // Ownership is part of the query: another organization's project is simply "not found",
    // so its existence is not revealed.
    @EntityGraph(attributePaths = {"organization", "category"})
    Optional<Project> findByIdAndOrganizationUserId(Long id, Long userId);

    // Public list. A null filter switches its condition off, so one query covers every
    // combination. The title match relies on MySQL's default case- and accent-insensitive
    // collation: "caddebostan" finds "Caddebostan", "cevre" finds "Çevre".
    @EntityGraph(attributePaths = {"organization", "category"})
    @Query("""
            select p from Project p
            where p.status = :status
              and p.endDate >= :today
              and p.organization.user.enabled = true
              and (:categoryId is null or p.category.id = :categoryId)
              and (:city is null or p.city = :city)
              and (:q is null or p.title like concat('%', :q, '%'))
            order by p.startDate asc, p.id asc
            """)
    List<Project> search(@Param("status") ProjectStatus status,
                         @Param("today") LocalDate today,
                         @Param("categoryId") Long categoryId,
                         @Param("city") String city,
                         @Param("q") String q);

    // Public detail and the apply check. A project of a deactivated organization is hidden like
    // a draft: nobody would answer its applications.
    @EntityGraph(attributePaths = {"organization", "category"})
    @Query("""
            select p from Project p
            where p.id = :id and p.status = :status and p.organization.user.enabled = true
            """)
    Optional<Project> findVisibleByIdAndStatus(@Param("id") Long id, @Param("status") ProjectStatus status);

    // SELECT ... FOR UPDATE: the row stays locked until the transaction ends, so a second
    // approval for the same project waits here instead of reading the same quota count.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Project p where p.id = :id")
    Optional<Project> findByIdForUpdate(@Param("id") Long id);
}
