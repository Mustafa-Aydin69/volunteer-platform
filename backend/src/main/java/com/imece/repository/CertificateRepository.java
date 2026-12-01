package com.imece.repository;

import com.imece.entity.Certificate;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CertificateRepository extends JpaRepository<Certificate, Long> {

    // Hour entry closes once a certificate is issued: its total is frozen at issue time.
    boolean existsByApplicationId(Long applicationId);

    // Used to retry code generation on the rare clash, before the unique constraint would fail.
    boolean existsByCode(String code);

    // Volunteer dashboard.
    long countByApplicationVolunteerId(Long volunteerId);

    // Organization dashboard: certificates issued on the caller's projects.
    long countByApplicationProjectOrganizationUserId(Long userId);

    // The volunteer's certificates, newest first. "ApplicationVolunteerId" keeps it to the
    // caller's own; the graph loads everything CertificateResponse reads in one query.
    @EntityGraph(attributePaths = {"application", "application.project",
            "application.project.organization", "application.volunteer"})
    List<Certificate> findAllByApplicationVolunteerIdOrderByIssuedAtDesc(Long volunteerId);

    // The public verification page. Everything the page shows is loaded in one query.
    @EntityGraph(attributePaths = {"application", "application.project",
            "application.project.organization", "application.volunteer"})
    Optional<Certificate> findByCode(String code);

    // Certificates of one project, for the participant list. Only the application id and the
    // code are read; the id of a lazy application is known without loading it.
    List<Certificate> findAllByApplicationProjectId(Long projectId);
}
