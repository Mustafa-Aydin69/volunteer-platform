package com.imece.dto;

// One finished e-mail, ready for any sender: the HTML is already rendered, so the sender
// only delivers it and knows nothing about templates or business events.
public record EmailMessage(
        String toEmail,
        String toName,
        String subject,
        String htmlContent
) {
}
