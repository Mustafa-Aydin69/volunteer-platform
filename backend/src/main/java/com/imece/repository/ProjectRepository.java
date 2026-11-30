package com.imece.repository;

import com.imece.entity.Project;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    // Guards category deletion. Counts every project, including drafts and cancelled ones,
    // because each of them still holds a foreign key to the category.
    boolean existsByCategoryId(Long categoryId);

    // "OrganizationUserId" walks project.organization.user.id, so the logged-in user's id from
    // the token is enough; no separate organization lookup is needed. Organization and category
    // are loaded in the same query because every response shows their names.
    @EntityGraph(attributePaths = {"organization", "category"})
    List<Project> findAllByOrganizationUserIdOrderByCreatedAtDesc(Long userId);

    // Ownership is part of the query: another organization's project is simply "not found",
    // so its existence is not revealed.
    @EntityGraph(attributePaths = {"organization", "category"})
    Optional<Project> findByIdAndOrganizationUserId(Long id, Long userId);
}
