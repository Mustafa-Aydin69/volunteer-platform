package com.imece.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

// Used for both create and update. Rules that need other data (category exists, city is a
// province, dates relative to today, quota vs. approved volunteers) are checked in ProjectService.
public record ProjectRequest(

        @NotBlank(message = "Başlık boş olamaz")
        @Size(max = 150, message = "Başlık en fazla 150 karakter olabilir")
        String title,

        @NotBlank(message = "Açıklama boş olamaz")
        @Size(max = 5000, message = "Açıklama en fazla 5000 karakter olabilir")
        String description,

        @NotNull(message = "Kategori seçilmeli")
        Long categoryId,

        @NotBlank(message = "Şehir boş olamaz")
        String city,

        @NotBlank(message = "Adres boş olamaz")
        @Size(max = 255, message = "Adres en fazla 255 karakter olabilir")
        String address,

        @NotNull(message = "Başlangıç tarihi boş olamaz")
        LocalDate startDate,

        @NotNull(message = "Bitiş tarihi boş olamaz")
        LocalDate endDate,

        // Integer, not int: a missing value must fail @NotNull instead of silently becoming 0.
        @NotNull(message = "Kontenjan boş olamaz")
        @Min(value = 1, message = "Kontenjan en az 1 olmalı")
        @Max(value = 1000, message = "Kontenjan en fazla 1000 olabilir")
        Integer quota
) {
}
