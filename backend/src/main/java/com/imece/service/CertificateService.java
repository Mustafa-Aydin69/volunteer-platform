package com.imece.service;

import com.imece.dto.CertificateResponse;
import com.imece.entity.Application;
import com.imece.entity.Certificate;
import com.imece.entity.Project;
import com.imece.entity.User;
import com.imece.entity.enums.ApplicationStatus;
import com.imece.entity.enums.HourLogStatus;
import com.imece.entity.enums.ProjectStatus;
import com.imece.event.CertificateIssuedEvent;
import com.imece.exception.ApiException;
import com.imece.repository.ApplicationRepository;
import com.imece.repository.CertificateRepository;
import com.imece.repository.HourLogRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class CertificateService {

    // Same calendar as the other services: "has the project ended" is a Turkish date question.
    private static final ZoneId ZONE = ZoneId.of("Europe/Istanbul");
    // With a billion possible codes a clash is already rare; several in a row means a bug.
    private static final int MAX_CODE_ATTEMPTS = 5;

    private final CertificateRepository certificateRepository;
    private final ApplicationRepository applicationRepository;
    private final HourLogRepository hourLogRepository;
    private final CertificateCodeGenerator codeGenerator;
    private final String publicBaseUrl;
    private final ApplicationEventPublisher eventPublisher;

    public CertificateService(CertificateRepository certificateRepository,
                              ApplicationRepository applicationRepository,
                              HourLogRepository hourLogRepository,
                              CertificateCodeGenerator codeGenerator,
                              @Value("${app.public-base-url}") String publicBaseUrl,
                              ApplicationEventPublisher eventPublisher) {
        this.certificateRepository = certificateRepository;
        this.applicationRepository = applicationRepository;
        this.hourLogRepository = hourLogRepository;
        this.codeGenerator = codeGenerator;
        this.publicBaseUrl = publicBaseUrl;
        this.eventPublisher = eventPublisher;
    }

    // The total is frozen into the certificate. That is safe only because nothing can change
    // the approved hours afterwards: no pending log may remain, and hour entry closes once
    // the certificate exists.
    @Transactional
    public CertificateResponse create(Long userId, Long applicationId) {
        Application application = applicationRepository.findByIdAndProjectOrganizationUserId(applicationId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Başvuru bulunamadı"));
        ensureEligible(application);

        BigDecimal approvedHours = hourLogRepository.sumHours(application.getId(), HourLogStatus.APPROVED);
        if (approvedHours == null || approvedHours.signum() <= 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Onaylı saati olmayan gönüllüye belge oluşturulamaz");
        }

        Certificate certificate = certificateRepository.save(
                new Certificate(application, newUniqueCode(), approvedHours));
        CertificateResponse response = CertificateResponse.from(certificate, publicBaseUrl);
        User volunteer = application.getVolunteer();
        eventPublisher.publishEvent(new CertificateIssuedEvent(
                volunteer.getId(), volunteer.getEmail(), volunteer.getFullName(),
                response.organizationName(), response.projectTitle(), response.totalHours(),
                response.code(), response.url()));
        return response;
    }

    @Transactional(readOnly = true)
    public List<CertificateResponse> getMine(Long userId) {
        return certificateRepository.findAllByApplicationVolunteerIdOrderByIssuedAtDesc(userId).stream()
                .map(certificate -> CertificateResponse.from(certificate, publicBaseUrl))
                .toList();
    }

    // For the public page. Optional instead of an ApiException: the page answers a missing
    // code with an HTML "not found" view, not with the API's JSON error body.
    // Codes are always generated in upper case. Upper-casing the input with Locale.ROOT makes
    // "imc-..." work even where the column collation keeps "i" and "I" apart (Turkish).
    @Transactional(readOnly = true)
    public Optional<CertificateResponse> findByCode(String code) {
        return certificateRepository.findByCode(code.trim().toUpperCase(Locale.ROOT))
                .map(certificate -> CertificateResponse.from(certificate, publicBaseUrl));
    }

    // Cheap checks first, the database lookups last.
    private void ensureEligible(Application application) {
        if (application.getStatus() != ApplicationStatus.APPROVED) {
            throw new ApiException(HttpStatus.CONFLICT, "Sadece onaylı başvurulara belge oluşturulabilir");
        }
        Project project = application.getProject();
        if (project.getStatus() == ProjectStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "İptal edilmiş projeye belge oluşturulamaz");
        }
        // The last project day still counts as running: hours for it may not be logged yet.
        if (!project.getEndDate().isBefore(LocalDate.now(ZONE))) {
            throw new ApiException(HttpStatus.CONFLICT, "Proje bitmeden belge oluşturulamaz");
        }
        if (certificateRepository.existsByApplicationId(application.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "Bu başvuru için belge zaten oluşturuldu");
        }
        if (hourLogRepository.existsByApplicationIdAndStatus(application.getId(), HourLogStatus.PENDING)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bekleyen saat kaydı varken belge oluşturulamaz");
        }
    }

    private String newUniqueCode() {
        for (int attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
            String code = codeGenerator.generate();
            if (!certificateRepository.existsByCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("Could not generate a unique certificate code");
    }
}
