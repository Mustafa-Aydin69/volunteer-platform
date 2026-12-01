package com.imece.repository;

import com.imece.entity.NotificationLog;
import org.springframework.data.jpa.repository.JpaRepository;

// Only written to for now; the log is read in MySQL when a send needs to be traced.
public interface NotificationLogRepository extends JpaRepository<NotificationLog, Long> {
}
