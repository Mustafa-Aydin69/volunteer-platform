package com.imece.repository;

import com.imece.entity.Organization;
import com.imece.entity.enums.OrganizationStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrganizationRepository extends JpaRepository<Organization, Long> {

    // "UserId" is resolved through the user relation (organization.user.id), so no join is written by hand.
    Optional<Organization> findByUserId(Long userId);

    // The admin list shows each organization's contact person. Loading the lazy user in the
    // same query avoids one extra SELECT per row (the N+1 problem). Oldest first, so the
    // longest-waiting applications are at the top.
    @EntityGraph(attributePaths = "user")
    List<Organization> findAllByOrderByCreatedAtAsc();

    @EntityGraph(attributePaths = "user")
    List<Organization> findAllByStatusOrderByCreatedAtAsc(OrganizationStatus status);

    // Admin user list: the organizations behind a page of users, in one query instead of
    // one lookup per user.
    List<Organization> findAllByUserIdIn(Collection<Long> userIds);

    // Statistics: organizations in a status whose account is still active.
    long countByStatusAndUserEnabledTrue(OrganizationStatus status);
}
