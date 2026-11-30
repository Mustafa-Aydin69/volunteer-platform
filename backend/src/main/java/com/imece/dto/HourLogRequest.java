package com.imece.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

// Rules that need the database or the calendar (date inside the project, not in the future,
// 0.5-hour steps, daily cap) live in the service. @PastOrPresent is not used for workDate
// because it reads the JVM clock, while "today" in this app is Istanbul's date.
public record HourLogRequest(

        @NotNull(message = "Başvuru seçilmelidir")
        Long applicationId,

        @NotNull(message = "Tarih boş olamaz")
        LocalDate workDate,

        @NotNull(message = "Saat boş olamaz")
        @DecimalMin(value = "0.5", message = "Saat en az 0,5 olmalıdır")
        @DecimalMax(value = "12", message = "Saat en fazla 12 olabilir")
        @Digits(integer = 2, fraction = 1, message = "Saat en fazla bir ondalık basamak içerebilir")
        BigDecimal hours,

        @Size(max = 255, message = "Not en fazla 255 karakter olabilir")
        String note
) {
}
