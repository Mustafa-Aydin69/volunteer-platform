package com.imece.controller;

import com.imece.dto.AdminUserResponse;
import com.imece.dto.UserEnabledRequest;
import com.imece.entity.enums.Role;
import com.imece.service.UserAdminService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Admin-only through the /api/admin/** rule in SecurityConfig.
@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final UserAdminService userAdminService;

    public AdminUserController(UserAdminService userAdminService) {
        this.userAdminService = userAdminService;
    }

    // ?role=VOLUNTEER is optional; an unknown role name is a 400 from the type mismatch handler.
    @GetMapping
    public List<AdminUserResponse> list(@RequestParam(required = false) Role role) {
        return userAdminService.getAll(role);
    }

    // Body: {"enabled": false} to deactivate, {"enabled": true} to activate again.
    @PatchMapping("/{id}/enabled")
    public AdminUserResponse setEnabled(@PathVariable Long id, @Valid @RequestBody UserEnabledRequest request) {
        return userAdminService.setEnabled(id, request);
    }
}
