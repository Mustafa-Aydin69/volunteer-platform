package com.imece.dto;

import jakarta.validation.constraints.NotNull;

// Body of PATCH /api/admin/users/{id}/enabled. Boolean (not boolean) so that a missing field
// is a validation error instead of silently meaning false.
public record UserEnabledRequest(

        @NotNull(message = "Aktiflik durumu belirtilmelidir")
        Boolean enabled
) {
}
