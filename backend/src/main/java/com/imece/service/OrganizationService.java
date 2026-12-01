package com.imece.service;

import com.imece.dto.OrganizationResponse;
import com.imece.dto.RejectRequest;
import com.imece.entity.Organization;
import com.imece.entity.User;
import com.imece.entity.enums.OrganizationStatus;
import com.imece.event.OrganizationDecidedEvent;
import com.imece.exception.ApiException;
import com.imece.repository.OrganizationRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
public class OrganizationService {

    private final OrganizationRepository organizationRepository;
    private final ApplicationEventPublisher eventPublisher;

    public OrganizationService(OrganizationRepository organizationRepository,
                               ApplicationEventPublisher eventPublisher) {
        this.organizationRepository = organizationRepository;
        this.eventPublisher = eventPublisher;
    }

    // status is optional: null means "all organizations".
    @Transactional(readOnly = true)
    public List<OrganizationResponse> getAll(OrganizationStatus status) {
        List<Organization> organizations = status == null
                ? organizationRepository.findAllByOrderByCreatedAtAsc()
                : organizationRepository.findAllByStatusOrderByCreatedAtAsc(status);
        return organizations.stream()
                .map(OrganizationResponse::from)
                .toList();
    }

    @Transactional
    public OrganizationResponse approve(Long id) {
        Organization organization = findPending(id);
        organization.setStatus(OrganizationStatus.APPROVED);
        organization.setRejectionReason(null);
        publishDecided(organization);
        return OrganizationResponse.from(organization);
    }

    // The body is optional, so request can be null; a blank reason is stored as null so the
    // frontend only has to check one "no reason" case.
    @Transactional
    public OrganizationResponse reject(Long id, RejectRequest request) {
        Organization organization = findPending(id);
        String reason = request == null || !StringUtils.hasText(request.reason())
                ? null
                : request.reason().trim();
        organization.setStatus(OrganizationStatus.REJECTED);
        organization.setRejectionReason(reason);
        publishDecided(organization);
        return OrganizationResponse.from(organization);
    }

    // Read inside the transaction, where the lazy user can still be loaded; mailed after commit.
    private void publishDecided(Organization organization) {
        User user = organization.getUser();
        eventPublisher.publishEvent(new OrganizationDecidedEvent(
                user.getId(), user.getEmail(), user.getFullName(), organization.getName(),
                organization.getStatus() == OrganizationStatus.APPROVED, organization.getRejectionReason()));
    }

    // A decision is final: reversing an approval would strand the organization's published
    // projects and accepted volunteers, which needs its own rules.
    private Organization findPending(Long id) {
        Organization organization = organizationRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Kuruluş bulunamadı"));
        if (organization.getStatus() != OrganizationStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "Bu kuruluş için karar zaten verildi");
        }
        return organization;
    }
}
