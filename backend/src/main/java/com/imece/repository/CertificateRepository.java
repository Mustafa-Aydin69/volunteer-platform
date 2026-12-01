package com.imece.repository;

import com.imece.entity.Certificate;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CertificateRepository extends JpaRepository<Certificate, Long> {

    // Hour entry closes once a certificate is issued: its total is frozen at issue time.
    boolean existsByApplicationId(Long applicationId);

    // Used to retry code generation on the rare clash, before the unique constraint would fail.
    boolean existsByCode(String code);
}
