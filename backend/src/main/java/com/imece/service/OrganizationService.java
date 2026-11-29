package com.imece.service;

import com.imece.dto.OrganizationResponse;
import com.imece.entity.Organization;
import com.imece.entity.enums.OrganizationStatus;
import com.imece.exception.ApiException;
import com.imece.repository.OrganizationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class OrganizationService {

    private final OrganizationRepository organizationRepository;

    public OrganizationService(OrganizationRepository organizationRepository) {
        this.organizationRepository = organizationRepository;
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
        return OrganizationResponse.from(organization);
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
