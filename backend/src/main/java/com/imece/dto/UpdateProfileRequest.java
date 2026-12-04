package com.imece.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// E-mail and organization name are deliberately absent: a new address would need to be
// verified, and a new name would bypass the admin approval.
public record UpdateProfileRequest(

        @NotBlank(message = "Ad soyad boş olamaz")
        @Size(max = 100, message = "Ad soyad en fazla 100 karakter olabilir")
        String fullName,

        @NotBlank(message = "Şehir boş olamaz")
        @Size(max = 50, message = "Şehir en fazla 50 karakter olabilir")
        String city
) {
}
