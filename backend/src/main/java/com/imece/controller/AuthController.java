package com.imece.controller;

import com.imece.config.AuthenticatedUser;
import com.imece.dto.AuthResponse;
import com.imece.dto.UpdateProfileRequest;
import com.imece.dto.ResetPasswordRequest;
import com.imece.dto.ForgotPasswordRequest;
import com.imece.dto.ChangePasswordRequest;
import com.imece.dto.LoginRequest;
import com.imece.dto.RegisterRequest;
import com.imece.dto.UserResponse;
import com.imece.service.AuthService;
import com.imece.service.PasswordService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// Thin HTTP layer: validates the body and delegates; all business rules live in AuthService.
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    private final PasswordService passwordService;

    public AuthController(AuthService authService, PasswordService passwordService) {
        this.authService = authService;
        this.passwordService = passwordService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    // Protected by anyRequest().authenticated(): without a valid token the request never
    // gets here, so "me" is always the principal the JWT filter put in the security context.
    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal AuthenticatedUser me) {
        return authService.getCurrentUser(me.id());
    }

    @PutMapping("/me")
    public UserResponse updateProfile(@AuthenticationPrincipal AuthenticatedUser me,
                                      @Valid @RequestBody UpdateProfileRequest request) {
        return authService.updateProfile(me.id(), request);
    }

    @PutMapping("/me/password")
    public AuthResponse changePassword(@AuthenticationPrincipal AuthenticatedUser me,
                                       @Valid @RequestBody ChangePasswordRequest request) {
        return passwordService.changePassword(me.id(), request);
    }

    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordService.requestReset(request.email());
    }

    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordService.resetPassword(request);
    }
}
