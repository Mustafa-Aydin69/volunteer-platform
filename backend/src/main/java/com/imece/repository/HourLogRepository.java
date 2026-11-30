package com.imece.repository;

import com.imece.entity.HourLog;
import com.imece.entity.enums.HourLogStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;

public interface HourLogRepository extends JpaRepository<HourLog, Long> {

    // Hours already claimed for one day of one application, for the daily cap. The caller
    // passes the statuses that count (rejected logs do not). excludeId leaves out the log
    // being edited so its old value is not counted twice; null on create. coalesce turns
    // "no rows" into 0 instead of null.
    @Query("""
            select coalesce(sum(h.hours), 0) from HourLog h
            where h.application.id = :applicationId
              and h.workDate = :workDate
              and h.status in :statuses
              and (:excludeId is null or h.id <> :excludeId)
            """)
    BigDecimal sumHoursForDay(@Param("applicationId") Long applicationId,
                              @Param("workDate") LocalDate workDate,
                              @Param("statuses") Collection<HourLogStatus> statuses,
                              @Param("excludeId") Long excludeId);
}
