package com.imece.service;

import com.imece.dto.EmailMessage;

// The rest of the app depends on this interface, not on Brevo. Moving to another provider,
// or a fake one in tests, means a new implementation and no change to the callers.
public interface EmailSender {

    // Throws when the message could not be handed over; the caller records the failure.
    void send(EmailMessage message);

    // False when sending is switched off, e.g. no API key in the environment.
    boolean isEnabled();
}
