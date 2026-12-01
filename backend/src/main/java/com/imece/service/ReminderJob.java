package com.imece.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// Only the timer. The cron comes from app.reminder.cron (REMINDER_CRON), read in Istanbul time
// so "09:00" means 09:00 in Turkey even on a UTC server. Calling another bean, rather than
// putting @Transactional here, makes sure the call goes through Spring's transaction proxy.
@Component
public class ReminderJob {

    private final ReminderService reminderService;

    public ReminderJob(ReminderService reminderService) {
        this.reminderService = reminderService;
    }

    @Scheduled(cron = "${app.reminder.cron}", zone = "Europe/Istanbul")
    public void run() {
        reminderService.sendDueReminders();
    }
}
