package com.imece.service;

import com.imece.dto.EmailMessage;
import com.imece.dto.Notification;
import com.imece.entity.NotificationLog;
import com.imece.entity.User;
import com.imece.entity.enums.NotificationStatus;
import com.imece.repository.NotificationLogRepository;
import com.imece.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.thymeleaf.ITemplateEngine;
import org.thymeleaf.context.Context;

import java.util.Locale;

// Renders, sends and records one e-mail. It runs on a mail thread after the business
// transaction has committed, so nothing here can undo or slow down the action that caused it.
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);
    private static final String TEMPLATE = "mail/notification";
    private static final Locale TURKISH = Locale.forLanguageTag("tr-TR");
    // notification_logs.subject is VARCHAR(200); a long project title must not break the insert.
    private static final int MAX_SUBJECT_LENGTH = 200;

    private final EmailSender emailSender;
    private final ITemplateEngine templateEngine;
    private final NotificationLogRepository notificationLogRepository;
    private final UserRepository userRepository;
    private final TransactionTemplate transactionTemplate;

    public NotificationService(EmailSender emailSender, ITemplateEngine templateEngine,
                               NotificationLogRepository notificationLogRepository,
                               UserRepository userRepository, TransactionTemplate transactionTemplate) {
        this.emailSender = emailSender;
        this.templateEngine = templateEngine;
        this.notificationLogRepository = notificationLogRepository;
        this.userRepository = userRepository;
        this.transactionTemplate = transactionTemplate;
    }

    // One attempt, no retry: a failure is logged as FAILED and the user simply gets no mail.
    public void send(Notification notification) {
        String subject = truncate(notification.subject());
        // One place for every mail type: a deactivated account gets no mail at all, including
        // reminders. The extra SELECT per mail is cheap next to the HTTP call to Brevo.
        if (!isActiveRecipient(notification.userId())) {
            log.info("E-mail not sent (recipient deactivated): type={}, userId={}",
                    notification.type(), notification.userId());
            return;
        }
        if (!emailSender.isEnabled()) {
            // No key: development without Brevo. Nothing is stored, see the design notes.
            log.info("E-mail not sent (Brevo disabled): type={}, to={}, subject={}",
                    notification.type(), notification.email(), subject);
            return;
        }

        EmailMessage message = new EmailMessage(notification.email(), notification.name(), subject,
                render(notification));
        NotificationStatus status;
        try {
            emailSender.send(message);
            status = NotificationStatus.SENT;
        } catch (RuntimeException e) {
            // Only the message: the exception text never contains the API key, but the request
            // headers could, so they are not logged.
            log.warn("E-mail failed: type={}, to={}, reason={}",
                    notification.type(), notification.email(), e.getMessage());
            status = NotificationStatus.FAILED;
        }
        record(notification, subject, status);
    }

    private String render(Notification notification) {
        Context context = new Context(TURKISH);
        context.setVariable("heading", notification.heading());
        context.setVariable("name", notification.name());
        context.setVariable("paragraphs", notification.paragraphs());
        context.setVariable("actionLabel", notification.actionLabel());
        context.setVariable("actionUrl", notification.actionUrl());
        return templateEngine.process(TEMPLATE, context);
    }

    // A short transaction of its own, opened only after the HTTP call: holding a database
    // connection while waiting up to 15 seconds for Brevo would starve other requests.
    // getReferenceById gives a proxy that carries the id, so no SELECT on users is needed.
    private void record(Notification notification, String subject, NotificationStatus status) {
        transactionTemplate.executeWithoutResult(tx -> notificationLogRepository.save(new NotificationLog(
                userRepository.getReferenceById(notification.userId()), notification.type(), subject, status)));
    }

    private boolean isActiveRecipient(Long userId) {
        return userRepository.findById(userId).map(User::isEnabled).orElse(false);
    }

    private String truncate(String subject) {
        return subject.length() <= MAX_SUBJECT_LENGTH ? subject : subject.substring(0, MAX_SUBJECT_LENGTH);
    }
}
