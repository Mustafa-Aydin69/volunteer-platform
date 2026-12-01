package com.imece.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

// Turns on @Async. E-mails are sent on Spring Boot's shared task pool, so a slow Brevo call
// never holds up the HTTP request that caused it.
@Configuration
@EnableAsync
public class AsyncConfig {
}
