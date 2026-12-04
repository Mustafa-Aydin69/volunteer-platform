package com.imece.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record ForgotPasswordRequest(

        @NotBlank(message = "E-posta boş olamaz")
        @Email(message = "E-posta geçerli değil")
        String email
) {
}
