package com.imece.service;

import com.imece.dto.HourLogRequest;
import com.imece.dto.HourLogResponse;
import com.imece.dto.ParticipantResponse;
import com.imece.dto.RejectRequest;
import com.imece.entity.Application;
import com.imece.entity.Certificate;
import com.imece.entity.HourLog;
import com.imece.entity.Project;
import com.imece.entity.enums.ApplicationStatus;
import com.imece.entity.enums.HourLogStatus;
import com.imece.entity.enums.ProjectStatus;
import com.imece.exception.ApiException;
import com.imece.repository.ApplicationRepository;
import com.imece.repository.CertificateRepository;
import com.imece.repository.HourLogRepository;
import com.imece.repository.ProjectRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class HourLogService {

    // Same calendar as the other services: "not in the future" is a Turkish date question.
    private static final ZoneId ZONE = ZoneId.of("Europe/Istanbul");
    private static final BigDecimal STEP = new BigDecimal("0.5");
    private static final BigDecimal DAILY_LIMIT = new BigDecimal("12");
    // Rejected logs do not count toward the daily cap: those hours were never accepted.
    private static final List<HourLogStatus> COUNTED = List.of(HourLogStatus.PENDING, HourLogStatus.APPROVED);

    private final HourLogRepository hourLogRepository;
    private final ApplicationRepository applicationRepository;
    private final CertificateRepository certificateRepository;
    private final ProjectRepository projectRepository;

    public HourLogService(HourLogRepository hourLogRepository,
                          ApplicationRepository applicationRepository,
                          CertificateRepository certificateRepository,
                          ProjectRepository projectRepository) {
        this.hourLogRepository = hourLogRepository;
        this.applicationRepository = applicationRepository;
        this.certificateRepository = certificateRepository;
        this.projectRepository = projectRepository;
    }

    // The application lookup includes the volunteer id, so hours can only be logged on the
    // caller's own application; someone else's is "not found".
    @Transactional
    public HourLogResponse create(Long userId, HourLogRequest request) {
        Application application = applicationRepository.findByIdAndVolunteerId(request.applicationId(), userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Başvuru bulunamadı"));
        ensureOpenForEntry(application);
        validateEntry(application, request.workDate(), request.hours(), null);

        HourLog log = hourLogRepository.save(
                new HourLog(application, request.workDate(), request.hours(), cleanNote(request.note())));
        return HourLogResponse.from(log);
    }

    @Transactional(readOnly = true)
    public List<HourLogResponse> getMine(Long userId) {
        return hourLogRepository.findAllByApplicationVolunteerIdOrderByWorkDateDescIdDesc(userId).stream()
                .map(HourLogResponse::from)
                .toList();
    }

    // The same request body as create, so the same rules apply. The log stays on its
    // application: moving hours to another project would be a new entry, not an edit.
    @Transactional
    public HourLogResponse update(Long userId, Long logId, HourLogRequest request) {
        HourLog log = findMine(userId, logId);
        ensurePending(log, "Sadece bekleyen kayıtlar düzenlenebilir");
        Application application = log.getApplication();
        if (!application.getId().equals(request.applicationId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Kaydın başvurusu değiştirilemez");
        }
        ensureOpenForEntry(application);
        validateEntry(application, request.workDate(), request.hours(), log.getId());

        log.setWorkDate(request.workDate());
        log.setHours(request.hours());
        log.setNote(cleanNote(request.note()));
        return HourLogResponse.from(log);
    }

    // Only a pending log may go: an approved one already counts toward the certificate,
    // and a rejected one is kept as the record of the decision.
    @Transactional
    public void delete(Long userId, Long logId) {
        HourLog log = findMine(userId, logId);
        ensurePending(log, "Sadece bekleyen kayıtlar silinebilir");
        hourLogRepository.delete(log);
    }

    // Both filters are optional. A foreign project id returns an empty list rather than 404,
    // as for applications: it filters "my logs", it does not look up a project.
    @Transactional(readOnly = true)
    public List<HourLogResponse> getForOrganization(Long userId, Long projectId, HourLogStatus status) {
        return hourLogRepository.findForOrganization(userId, projectId, status).stream()
                .map(HourLogResponse::from)
                .toList();
    }

    // No lock needed: approving hours takes no shared resource like a quota seat. A cancelled
    // project does not block the decision: the work before cancellation really happened.
    @Transactional
    public HourLogResponse approve(Long userId, Long logId) {
        HourLog log = findForOrganization(userId, logId);
        ensurePending(log, "Bu kayıt için karar zaten verildi");
        log.setStatus(HourLogStatus.APPROVED);
        log.setDecidedAt(LocalDateTime.now());
        return HourLogResponse.from(log);
    }

    // The body may be missing; a blank reason is stored as null, as for applications.
    @Transactional
    public HourLogResponse reject(Long userId, Long logId, RejectRequest request) {
        HourLog log = findForOrganization(userId, logId);
        ensurePending(log, "Bu kayıt için karar zaten verildi");
        String reason = request == null ? null : request.reason();
        log.setStatus(HourLogStatus.REJECTED);
        log.setRejectionReason(StringUtils.hasText(reason) ? reason.trim() : null);
        log.setDecidedAt(LocalDateTime.now());
        return HourLogResponse.from(log);
    }

    // A fixed number of queries whatever the roster size: the approved applications, every
    // total in one grouped sum, and the project's certificates. Maps join them in memory; a
    // volunteer without logs gets 0 / 0, one without a certificate gets a null code.
    @Transactional(readOnly = true)
    public List<ParticipantResponse> getParticipants(Long userId, Long projectId) {
        // Unlike the list filters, this is a lookup of one project, so a foreign id is a 404.
        projectRepository.findByIdAndOrganizationUserId(projectId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Proje bulunamadı"));

        Map<Long, HourLogRepository.ApplicationHours> totals = hourLogRepository
                .sumHoursByApplication(projectId, HourLogStatus.APPROVED, HourLogStatus.PENDING).stream()
                .collect(Collectors.toMap(HourLogRepository.ApplicationHours::getApplicationId,
                        Function.identity()));
        Map<Long, String> certificateCodes = certificateRepository.findAllByApplicationProjectId(projectId).stream()
                .collect(Collectors.toMap(certificate -> certificate.getApplication().getId(),
                        Certificate::getCode));

        return applicationRepository
                .findAllByProjectIdAndStatusOrderByVolunteerFullNameAsc(projectId, ApplicationStatus.APPROVED)
                .stream()
                .map(application -> {
                    HourLogRepository.ApplicationHours hours = totals.get(application.getId());
                    return ParticipantResponse.from(application,
                            hours == null ? BigDecimal.ZERO : orZero(hours.getApprovedHours()),
                            hours == null ? BigDecimal.ZERO : orZero(hours.getPendingHours()),
                            certificateCodes.get(application.getId()));
                })
                .toList();
    }

    private BigDecimal orZero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private HourLog findForOrganization(Long userId, Long logId) {
        return hourLogRepository.findByIdAndApplicationProjectOrganizationUserId(logId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Saat kaydı bulunamadı"));
    }

    private HourLog findMine(Long userId, Long logId) {
        return hourLogRepository.findByIdAndApplicationVolunteerId(logId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Saat kaydı bulunamadı"));
    }

    private void ensurePending(HourLog log, String message) {
        if (log.getStatus() != HourLogStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, message);
        }
    }

    // Conditions on the application as a whole: is this volunteer still allowed to log here?
    private void ensureOpenForEntry(Application application) {
        if (application.getStatus() != ApplicationStatus.APPROVED) {
            throw new ApiException(HttpStatus.CONFLICT, "Sadece onaylı başvurulara saat girilebilir");
        }
        if (application.getProject().getStatus() == ProjectStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "İptal edilmiş projeye saat girilemez");
        }
        if (certificateRepository.existsByApplicationId(application.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "Belge oluşturulduğu için saat girişi kapandı");
        }
    }

    // Conditions on this one entry. Bad dates and odd hour values are input errors (400);
    // the daily cap depends on what is already stored, so breaking it is a conflict (409).
    // excludeId is the log being edited, so its old hours are not counted against itself.
    private void validateEntry(Application application, LocalDate workDate, BigDecimal hours, Long excludeId) {
        Project project = application.getProject();
        if (workDate.isBefore(project.getStartDate()) || workDate.isAfter(project.getEndDate())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tarih proje tarihleri arasında olmalıdır");
        }
        if (workDate.isAfter(today())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "İleri bir tarihe saat girilemez");
        }
        // 1.3 passes @Digits but is not a half-hour step; remainder 0 means a multiple of 0.5.
        if (hours.remainder(STEP).signum() != 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Saat 0,5'in katı olmalıdır");
        }
        BigDecimal alreadyLogged = hourLogRepository.sumHoursForDay(
                application.getId(), workDate, COUNTED, excludeId);
        if (alreadyLogged.add(hours).compareTo(DAILY_LIMIT) > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Bir gün için toplam saat 12'yi geçemez");
        }
    }

    // An empty or whitespace-only note is stored as null, so "no note" has one form.
    private String cleanNote(String note) {
        return StringUtils.hasText(note) ? note.trim() : null;
    }

    private LocalDate today() {
        return LocalDate.now(ZONE);
    }
}
