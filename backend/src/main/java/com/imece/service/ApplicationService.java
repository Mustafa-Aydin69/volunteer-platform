package com.imece.service;

import com.imece.dto.ApplicationRequest;
import com.imece.dto.ApplicationResponse;
import com.imece.dto.RejectRequest;
import com.imece.entity.Application;
import com.imece.entity.Organization;
import com.imece.entity.Project;
import com.imece.entity.User;
import com.imece.entity.enums.ApplicationStatus;
import com.imece.entity.enums.ProjectStatus;
import com.imece.event.ApplicationDecidedEvent;
import com.imece.event.ApplicationSubmittedEvent;
import com.imece.exception.ApiException;
import com.imece.repository.ApplicationRepository;
import com.imece.repository.ProjectRepository;
import com.imece.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

@Service
public class ApplicationService {

    // Same calendar as ProjectService: "has the project ended" is a Turkish date question.
    private static final ZoneId ZONE = ZoneId.of("Europe/Istanbul");

    private final ApplicationRepository applicationRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ApplicationService(ApplicationRepository applicationRepository,
                              ProjectRepository projectRepository,
                              UserRepository userRepository,
                              ApplicationEventPublisher eventPublisher) {
        this.applicationRepository = applicationRepository;
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.eventPublisher = eventPublisher;
    }

    // A volunteer has at most one row per project. A withdrawn row is reused (back to
    // PENDING) instead of inserting a second one, which the unique constraint would reject.
    @Transactional
    public ApplicationResponse apply(Long userId, ApplicationRequest request) {
        // Drafts and cancelled projects are invisible to volunteers, so they are "not found".
        Project project = projectRepository.findVisibleByIdAndStatus(request.projectId(), ProjectStatus.PUBLISHED)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Proje bulunamadı"));
        LocalDate today = today();
        if (project.getEndDate().isBefore(today)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bitmiş projeye başvurulamaz");
        }

        Optional<Application> existing =
                applicationRepository.findByProjectIdAndVolunteerId(project.getId(), userId);
        existing.ifPresent(this::ensureCanReapply);
        ensureQuotaLeft(project);

        String motivation = request.motivation().trim();
        Application application;
        if (existing.isPresent()) {
            application = existing.get();
            reopen(application, motivation);
        } else {
            application = applicationRepository.save(
                    new Application(project, findUser(userId), motivation));
        }
        publishSubmitted(application);
        return ApplicationResponse.from(application, today);
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> getMine(Long userId) {
        LocalDate today = today();
        return applicationRepository.findAllByVolunteerIdOrderByAppliedAtDesc(userId).stream()
                .map(application -> ApplicationResponse.from(application, today))
                .toList();
    }

    // Both filters are optional. An unknown or foreign project id returns an empty list
    // rather than 404: it is a filter over "my applications", not a lookup of one project.
    @Transactional(readOnly = true)
    public List<ApplicationResponse> getForOrganization(Long userId, Long projectId, ApplicationStatus status) {
        LocalDate today = today();
        return applicationRepository.findForOrganization(userId, projectId, status).stream()
                .map(application -> ApplicationResponse.from(application, today))
                .toList();
    }

    // Allowed only before the project starts: after that the organization is counting on
    // the volunteer. The approved seat is freed simply because the status leaves APPROVED.
    @Transactional
    public ApplicationResponse withdraw(Long userId, Long applicationId) {
        Application application = applicationRepository.findByIdAndVolunteerId(applicationId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Başvuru bulunamadı"));
        ApplicationStatus status = application.getStatus();
        if (status != ApplicationStatus.PENDING && status != ApplicationStatus.APPROVED) {
            throw new ApiException(HttpStatus.CONFLICT, "Bu başvuru geri çekilemez");
        }
        LocalDate today = today();
        if (!application.getProject().getStartDate().isAfter(today)) {
            throw new ApiException(HttpStatus.CONFLICT, "Başlamış projeden başvuru geri çekilemez");
        }
        application.setStatus(ApplicationStatus.WITHDRAWN);
        return ApplicationResponse.from(application, today);
    }

    // Quota race: two approvals for the last seat must not both pass. The project row is
    // locked first, so the second request waits until the first commits. READ_COMMITTED makes
    // the count after the lock see that commit; under MySQL's default REPEATABLE_READ the count
    // would reuse the snapshot taken by the first read and still show the old number.
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ApplicationResponse approve(Long userId, Long applicationId) {
        Application application = findForOrganization(userId, applicationId);
        ensurePending(application);
        Project project = projectRepository.findByIdForUpdate(application.getProject().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Proje bulunamadı"));
        LocalDate today = today();
        if (project.getStatus() == ProjectStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "İptal edilmiş projede başvuru onaylanamaz");
        }
        if (project.getEndDate().isBefore(today)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bitmiş projede başvuru onaylanamaz");
        }
        ensureQuotaLeft(project);

        application.setStatus(ApplicationStatus.APPROVED);
        application.setDecidedAt(LocalDateTime.now());
        publishDecided(application);
        return ApplicationResponse.from(application, today);
    }

    // No lock needed: rejecting frees nothing and takes no seat. The body may be missing;
    // a blank reason is stored as null, as for organization rejections.
    @Transactional
    public ApplicationResponse reject(Long userId, Long applicationId, RejectRequest request) {
        Application application = findForOrganization(userId, applicationId);
        ensurePending(application);
        String reason = request == null ? null : request.reason();
        application.setStatus(ApplicationStatus.REJECTED);
        application.setRejectionReason(StringUtils.hasText(reason) ? reason.trim() : null);
        application.setDecidedAt(LocalDateTime.now());
        publishDecided(application);
        return ApplicationResponse.from(application, today());
    }

    // Events carry plain values read here, inside the transaction, where lazy fields such as
    // the organization's user can still be loaded. The mail itself goes out after commit.
    private void publishSubmitted(Application application) {
        Project project = application.getProject();
        User volunteer = application.getVolunteer();
        Organization organization = project.getOrganization();
        User organizationUser = organization.getUser();
        eventPublisher.publishEvent(new ApplicationSubmittedEvent(
                volunteer.getId(), volunteer.getEmail(), volunteer.getFullName(),
                organizationUser.getId(), organizationUser.getEmail(), organizationUser.getFullName(),
                organization.getName(), project.getTitle()));
    }

    private void publishDecided(Application application) {
        Project project = application.getProject();
        User volunteer = application.getVolunteer();
        eventPublisher.publishEvent(new ApplicationDecidedEvent(
                volunteer.getId(), volunteer.getEmail(), volunteer.getFullName(),
                project.getOrganization().getName(), project.getTitle(), project.getStartDate(),
                application.getStatus() == ApplicationStatus.APPROVED, application.getRejectionReason()));
    }

    private Application findForOrganization(Long userId, Long applicationId) {
        return applicationRepository.findByIdAndProjectOrganizationUserId(applicationId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Başvuru bulunamadı"));
    }

    // A decision is final: an approved volunteer who cannot come withdraws instead.
    private void ensurePending(Application application) {
        if (application.getStatus() != ApplicationStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "Bu başvuru için karar zaten verildi");
        }
    }

    // Only a withdrawn application may be opened again. A rejection is the organization's
    // decision and is not bypassed by applying once more.
    private void ensureCanReapply(Application application) {
        ApplicationStatus status = application.getStatus();
        if (status == ApplicationStatus.REJECTED) {
            throw new ApiException(HttpStatus.CONFLICT, "Bu projeye başvurunuz reddedildi");
        }
        if (status != ApplicationStatus.WITHDRAWN) {
            throw new ApiException(HttpStatus.CONFLICT, "Bu projeye zaten başvurdunuz");
        }
    }

    // Applying to a full project is blocked too: such an application could never be approved.
    private void ensureQuotaLeft(Project project) {
        long approved = applicationRepository.countByProjectIdAndStatus(
                project.getId(), ApplicationStatus.APPROVED);
        if (approved >= project.getQuota()) {
            throw new ApiException(HttpStatus.CONFLICT, "Kontenjan dolu");
        }
    }

    // Everything from the previous round is cleared so the row reads like a fresh application.
    // The row is managed, so dirty checking writes these changes at commit; no save() needed.
    private void reopen(Application application, String motivation) {
        application.setMotivation(motivation);
        application.setStatus(ApplicationStatus.PENDING);
        application.setAppliedAt(LocalDateTime.now());
        application.setRejectionReason(null);
        application.setDecidedAt(null);
        application.setReminderSentAt(null);
    }

    // The security filter has already loaded this user for the request, so a miss here
    // means the account vanished mid-request rather than bad input.
    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Kullanıcı bulunamadı"));
    }

    private LocalDate today() {
        return LocalDate.now(ZONE);
    }
}
