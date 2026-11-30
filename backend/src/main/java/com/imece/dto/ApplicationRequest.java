package com.imece.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// The volunteer only says which project and why. Who applies comes from the token, and the
// status always starts as PENDING, so neither is accepted from the request body.
public record ApplicationRequest(

        @NotNull(message = "Proje seçilmelidir")
        Long projectId,

        @NotBlank(message = "Motivasyon boş olamaz")
        @Size(max = 1000, message = "Motivasyon en fazla 1000 karakter olabilir")
        String motivation
) {
}
