package com.imece.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.StringUtils;

// Binds the app.brevo.* block of application.yml. The key comes from the BREVO_API_KEY
// environment variable and never from the repository.
@ConfigurationProperties(prefix = "app.brevo")
public record BrevoProperties(String apiKey, String senderEmail, String senderName, String baseUrl) {

    // Without a key or a verified sender there is nothing Brevo would accept, so sending is off.
    public boolean enabled() {
        return StringUtils.hasText(apiKey) && StringUtils.hasText(senderEmail);
    }
}
