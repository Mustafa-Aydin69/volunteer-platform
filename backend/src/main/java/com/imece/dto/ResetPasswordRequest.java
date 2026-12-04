package com.imece.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(

        @NotBlank(message = "Sıfırlama bağlantısı geçersiz")
        String token,

        @NotBlank(message = "Yeni şifre boş olamaz")
        @Size(min = 8, max = 72, message = "Şifre 8 ile 72 karakter arasında olmalı")
        String newPassword
) {
}
