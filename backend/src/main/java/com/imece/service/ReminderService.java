package com.imece.service;

import com.imece.entity.Application;
import com.imece.entity.Project;
import com.imece.entity.User;
import com.imece.entity.enums.ApplicationStatus;
import com.imece.entity.enums.ProjectStatus;
import com.imece.event.ReminderDueEvent;
import com.imece.repository.ApplicationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

// The reminder rule itself, kept apart from the timer (ReminderJob) so it is one transactional
// method that could also be called from elsewhere, e.g. an admin button later.
@Service
public class ReminderService {

    private static final Logger log = LoggerFactory.getLogger(ReminderService.class);
    // "Tomorrow" is a Turkish calendar day, as everywhere else in the app.
    private static final ZoneId ZONE = ZoneId.of("Europe/Istanbul");

    private final ApplicationRepository applicationRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ReminderService(ApplicationRepository applicationRepository, ApplicationEventPublisher eventPublisher) {
        this.applicationRepository = applicationRepository;
        this.eventPublisher = eventPublisher;
    }

    // reminderSentAt is set in the same transaction that publishes the events, so the next run
    // skips these rows. The mails go out after commit; a Brevo failure is logged as FAILED and
    // is not retried, which is the same rule as for every other mail.
    @Transactional
    public int sendDueReminders() {
        LocalDate tomorrow = LocalDate.now(ZONE).plusDays(1);
        List<Application> due = applicationRepository.findDueReminders(
                tomorrow, ApplicationStatus.APPROVED, ProjectStatus.PUBLISHED);
        LocalDateTime now = LocalDateTime.now();
        for (Application application : due) {
            application.setReminderSentAt(now);
            Project project = application.getProject();
            User volunteer = application.getVolunteer();
            eventPublisher.publishEvent(new ReminderDueEvent(
                    volunteer.getId(), volunteer.getEmail(), volunteer.getFullName(),
                    project.getOrganization().getName(), project.getTitle(), project.getStartDate(),
                    project.getCity(), project.getAddress()));
        }
        log.info("Reminder run for projects starting {}: {} reminder(s)", tomorrow, due.size());
        return due.size();
    }
}
