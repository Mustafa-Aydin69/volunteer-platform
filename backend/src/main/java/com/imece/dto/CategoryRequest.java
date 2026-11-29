package com.imece.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Used for both create and rename: a category has no other editable field.
// The size limit mirrors the column length, same as RegisterRequest.
public record CategoryRequest(

        @NotBlank(message = "Kategori adı boş olamaz")
        @Size(max = 80, message = "Kategori adı en fazla 80 karakter olabilir")
        String name
) {
}
