package com.imece.service;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.imece.config.BrevoProperties;
import com.imece.dto.EmailMessage;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;

// Brevo Transactional Email API: POST /v3/smtp/email with the key in the "api-key" header.
// Any non-2xx answer makes RestClient throw, which the caller records as FAILED.
@Service
public class BrevoEmailSender implements EmailSender {

    private final BrevoProperties properties;
    private final RestClient restClient;

    // The Boot-provided builder already carries the app's JSON settings. Short timeouts keep a
    // hanging Brevo from tying up the mail threads.
    public BrevoEmailSender(BrevoProperties properties, RestClient.Builder builder) {
        this.properties = properties;
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(10));
        this.restClient = builder
                .baseUrl(properties.baseUrl())
                .requestFactory(requestFactory)
                .defaultHeader("api-key", properties.apiKey())
                .build();
    }

    @Override
    public boolean isEnabled() {
        return properties.enabled();
    }

    @Override
    public void send(EmailMessage message) {
        BrevoRequest request = new BrevoRequest(
                new Contact(properties.senderEmail(), properties.senderName()),
                List.of(new Contact(message.toEmail(), message.toName())),
                message.subject(),
                message.htmlContent());
        restClient.post()
                .uri("/smtp/email")
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .toBodilessEntity();
    }

    // The JSON body Brevo expects. Records become JSON objects with the same field names.
    private record BrevoRequest(Contact sender, List<Contact> to, String subject, String htmlContent) {
    }

    // A missing name is left out of the JSON instead of being sent as null.
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private record Contact(String email, String name) {
    }
}
