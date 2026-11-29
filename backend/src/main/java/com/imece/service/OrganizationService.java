package com.imece.service;

import com.imece.dto.OrganizationResponse;
import com.imece.entity.Organization;
import com.imece.entity.enums.OrganizationStatus;
import com.imece.repository.OrganizationRepository;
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
}
