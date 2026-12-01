package com.imece.service;

import com.imece.dto.ProjectRequest;
import com.imece.dto.ProjectResponse;
import com.imece.entity.Category;
import com.imece.entity.Organization;
import com.imece.entity.Project;
import com.imece.entity.enums.ApplicationStatus;
import com.imece.entity.enums.OrganizationStatus;
import com.imece.entity.enums.ProjectStatus;
import com.imece.event.ProjectCancelledEvent;
import com.imece.exception.ApiException;
import com.imece.repository.ApplicationRepository;
import com.imece.repository.ApplicationRepository.ProjectCount;
import com.imece.repository.CategoryRepository;
import com.imece.repository.OrganizationRepository;
import com.imece.repository.ProjectRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ProjectService {

    // Project dates are Turkish calendar days. Fixing the zone keeps "today" correct even
    // when the server runs in UTC (as it will on AWS).
    private static final ZoneId ZONE = ZoneId.of("Europe/Istanbul");

    private final ProjectRepository projectRepository;
    private final OrganizationRepository organizationRepository;
    private final CategoryRepository categoryRepository;
    private final ApplicationRepository applicationRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ProjectService(ProjectRepository projectRepository,
                          OrganizationRepository organizationRepository,
                          CategoryRepository categoryRepository,
                          ApplicationRepository applicationRepository,
                          ApplicationEventPublisher eventPublisher) {
        this.projectRepository = projectRepository;
        this.organizationRepository = organizationRepository;
        this.categoryRepository = categoryRepository;
        this.applicationRepository = applicationRepository;
        this.eventPublisher = eventPublisher;
    }

    // Public list: published projects that have not ended, soonest first. Blank filters are
    // treated as "not given", so "?city=" behaves the same as no city parameter.
    @Transactional(readOnly = true)
    public List<ProjectResponse> getPublished(Long categoryId, String city, String q) {
        List<Project> projects = projectRepository.search(
                ProjectStatus.PUBLISHED, today(), categoryId, blankToNull(city), blankToNull(q));
        return toResponses(projects);
    }

    // Finished projects stay reachable here (shown as completed); drafts and cancelled
    // projects are hidden as if they did not exist.
    @Transactional(readOnly = true)
    public ProjectResponse getPublishedProject(Long projectId) {
        Project project = projectRepository.findVisibleByIdAndStatus(projectId, ProjectStatus.PUBLISHED)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Proje bulunamadı"));
        return ProjectResponse.from(project, countApproved(project.getId()), today());
    }

    // All of the organization's projects in every status, newest first. An organization that
    // is not approved yet can still call this; it simply has no projects.
    @Transactional(readOnly = true)
    public List<ProjectResponse> getMyProjects(Long userId) {
        List<Project> projects = projectRepository.findAllByOrganizationUserIdOrderByCreatedAtDesc(userId);
        return toResponses(projects);
    }

    @Transactional(readOnly = true)
    public ProjectResponse getMyProject(Long userId, Long projectId) {
        Project project = findOwnProject(userId, projectId);
        return ProjectResponse.from(project, countApproved(project.getId()), today());
    }

    // New projects start as DRAFT; publishing is a separate step.
    @Transactional
    public ProjectResponse create(Long userId, ProjectRequest request) {
        Organization organization = findApprovedOrganization(userId);
        LocalDate today = today();
        Category category = findCategory(request.categoryId());
        validateCity(request.city());
        validateStartNotInPast(request.startDate(), today);
        validateDateOrder(request);

        Project project = projectRepository.save(new Project(
                organization,
                category,
                request.title().trim(),
                request.description().trim(),
                request.city(),
                request.address().trim(),
                request.startDate(),
                request.endDate(),
                request.quota()));
        return ProjectResponse.from(project, 0, today);
    }

    @Transactional
    public ProjectResponse update(Long userId, Long projectId, ProjectRequest request) {
        Project project = findOwnProject(userId, projectId);
        LocalDate today = today();
        ensureEditable(project, today, "düzenlenemez");
        Category category = findCategory(request.categoryId());
        validateCity(request.city());
        // Only a changed start date is checked: a running project keeps its past start date.
        if (!request.startDate().equals(project.getStartDate())) {
            validateStartNotInPast(request.startDate(), today);
        }
        validateDateOrder(request);
        long approved = countApproved(project.getId());
        if (request.quota() < approved) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Kontenjan onaylı gönüllü sayısının (" + approved + ") altına düşürülemez");
        }

        project.setTitle(request.title().trim());
        project.setDescription(request.description().trim());
        project.setCategory(category);
        project.setCity(request.city());
        project.setAddress(request.address().trim());
        project.setStartDate(request.startDate());
        project.setEndDate(request.endDate());
        project.setQuota(request.quota());
        return ProjectResponse.from(project, approved, today);
    }

    // DRAFT -> PUBLISHED only. Going back to draft is not offered: volunteers may already
    // have applied to a published project.
    @Transactional
    public ProjectResponse publish(Long userId, Long projectId) {
        Project project = findOwnProject(userId, projectId);
        LocalDate today = today();
        ensureEditable(project, today, "yayınlanamaz");
        if (project.getStatus() != ProjectStatus.DRAFT) {
            throw new ApiException(HttpStatus.CONFLICT, "Proje zaten yayında");
        }
        project.setStatus(ProjectStatus.PUBLISHED);
        return ProjectResponse.from(project, countApproved(project.getId()), today);
    }

    // Cancelling keeps the row, so applications and their history stay intact. Volunteers whose
    // application was still pending or approved are told by e-mail after the commit.
    @Transactional
    public ProjectResponse cancel(Long userId, Long projectId) {
        Project project = findOwnProject(userId, projectId);
        if (project.getStatus() == ProjectStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "Proje zaten iptal edilmiş");
        }
        LocalDate today = today();
        ensureEditable(project, today, "iptal edilemez");
        project.setStatus(ProjectStatus.CANCELLED);
        publishCancelled(project);
        return ProjectResponse.from(project, countApproved(project.getId()), today);
    }

    // Rejected and withdrawn applicants are left out: the project no longer concerns them.
    private void publishCancelled(Project project) {
        List<ProjectCancelledEvent.Recipient> recipients = applicationRepository
                .findAllByProjectIdAndStatusIn(project.getId(),
                        List.of(ApplicationStatus.PENDING, ApplicationStatus.APPROVED))
                .stream()
                .map(application -> application.getVolunteer())
                .map(volunteer -> new ProjectCancelledEvent.Recipient(
                        volunteer.getId(), volunteer.getEmail(), volunteer.getFullName()))
                .toList();
        if (!recipients.isEmpty()) {
            eventPublisher.publishEvent(new ProjectCancelledEvent(project.getTitle(),
                    project.getOrganization().getName(), project.getStartDate(), recipients));
        }
    }

    // Hard delete is only for projects nobody applied to; otherwise cancel is the way out.
    @Transactional
    public void delete(Long userId, Long projectId) {
        Project project = findOwnProject(userId, projectId);
        if (applicationRepository.existsByProjectId(project.getId())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Başvurusu olan proje silinemez, iptal edebilirsiniz");
        }
        projectRepository.delete(project);
    }

    // Cancelled and finished projects are closed for every change; the verb completes the
    // message ("... düzenlenemez", "... yayınlanamaz").
    private void ensureEditable(Project project, LocalDate today, String verb) {
        if (project.getStatus() == ProjectStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "İptal edilmiş proje " + verb);
        }
        if (project.getEndDate().isBefore(today)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bitmiş proje " + verb);
        }
    }

    // 404 for both "does not exist" and "belongs to another organization".
    private Project findOwnProject(Long userId, Long projectId) {
        return projectRepository.findByIdAndOrganizationUserId(projectId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Proje bulunamadı"));
    }

    private long countApproved(Long projectId) {
        return applicationRepository.countByProjectIdAndStatus(projectId, ApplicationStatus.APPROVED);
    }

    // Two queries for any list size: the projects (with organization and category) and one
    // grouped count of approved applications.
    private List<ProjectResponse> toResponses(List<Project> projects) {
        if (projects.isEmpty()) {
            return List.of();
        }
        List<Long> ids = projects.stream().map(Project::getId).toList();
        Map<Long, Long> approved = applicationRepository
                .countByProjectIds(ids, ApplicationStatus.APPROVED).stream()
                .collect(Collectors.toMap(ProjectCount::getProjectId, ProjectCount::getTotal));
        LocalDate today = today();
        return projects.stream()
                .map(p -> ProjectResponse.from(p, approved.getOrDefault(p.getId(), 0L), today))
                .toList();
    }

    private Organization findApprovedOrganization(Long userId) {
        // Every ORGANIZATION user gets its organization row at registration, so a missing
        // row means a broken account rather than a normal case.
        Organization organization = organizationRepository.findByUserId(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Kuruluş kaydı bulunamadı"));
        if (organization.getStatus() != OrganizationStatus.APPROVED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Kuruluşunuz henüz onaylanmadı");
        }
        return organization;
    }

    // 400, not 404: the project is what is being created; a wrong category id is bad input.
    private Category findCategory(Long categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Kategori bulunamadı"));
    }

    private void validateCity(String city) {
        if (!TurkishCities.isValid(city)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Geçersiz şehir");
        }
    }

    private void validateStartNotInPast(LocalDate startDate, LocalDate today) {
        if (startDate.isBefore(today)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Başlangıç tarihi geçmişte olamaz");
        }
    }

    private void validateDateOrder(ProjectRequest request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Bitiş tarihi başlangıç tarihinden önce olamaz");
        }
    }

    private static String blankToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private LocalDate today() {
        return LocalDate.now(ZONE);
    }
}
