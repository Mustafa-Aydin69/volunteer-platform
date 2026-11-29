package com.imece.dto;

import jakarta.validation.constraints.Size;

// Shared by every reject action (organizations, applications, hour logs). The reason is
// optional; when given, the rejected side sees it. 255 matches the rejection_reason columns.
public record RejectRequest(

        @Size(max = 255, message = "Neden en fazla 255 karakter olabilir")
        String reason
) {
}
