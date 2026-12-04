package com.imece.event;

// Published by PasswordService. resetUrl carries the raw secret, so this record is only
// handed to the mail listener and never logged.
public record PasswordResetRequestedEvent(
        Long userId,
        String email,
        String fullName,
        String resetUrl
) {
}
