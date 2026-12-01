package com.imece.controller;

import com.imece.dto.AdminUserResponse;
import com.imece.entity.enums.Role;
import com.imece.service.UserAdminService;
import org.springframework.web.bind.annotation.GetMapping;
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
}
