package com.imece.dto;

import com.imece.entity.enums.NotificationType;

import java.util.List;

// Everything one e-mail needs, as plain values. Listeners build it from event data; the
// notification service renders it with the mail template, sends it and logs the result.
// actionLabel and actionUrl are both null for a mail without a button.
public record Notification(
        Long userId,
        String email,
        String name,
        NotificationType type,
        String subject,
        String heading,
        List<String> paragraphs,
        String actionLabel,
        String actionUrl
) {
}
