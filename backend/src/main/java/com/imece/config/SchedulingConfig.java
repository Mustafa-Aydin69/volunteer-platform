package com.imece.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

// Turns on @Scheduled. Without it the reminder job is a normal bean that never runs.
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
