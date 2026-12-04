package com.imece.service;

import com.imece.dto.AuthResponse;
import com.imece.dto.ChangePasswordRequest;
import com.imece.dto.ResetPasswordRequest;
import com.imece.entity.PasswordResetToken;
import com.imece.entity.User;
import com.imece.event.PasswordResetRequestedEvent;
import com.imece.exception.ApiException;
import com.imece.repository.PasswordResetTokenRepository;
import com.imece.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

// Everything that sets a new password on an existing account.
@Service
public class PasswordService {

    private static final int BCRYPT_MAX_BYTES = 72;
    private static final int TOKEN_BYTES = 32;
    private static final Duration LINK_VALIDITY = Duration.ofMinutes(30);
    // Stops the form from being used to flood someone's inbox or to burn the mail quota.
    private static final Duration RESEND_COOLDOWN = Duration.ofMinutes(5);
    private static final String INVALID_LINK = "Sıfırlama bağlantısı geçersiz ya da süresi dolmuş";

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthService authService;
    private final ApplicationEventPublisher eventPublisher;
    private final String frontendBaseUrl;
    private final SecureRandom random = new SecureRandom();

    public PasswordService(UserRepository userRepository, PasswordResetTokenRepository tokenRepository,
                           PasswordEncoder passwordEncoder, JwtService jwtService, AuthService authService,
                           ApplicationEventPublisher eventPublisher,
                           @Value("${app.frontend-base-url}") String frontendBaseUrl) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authService = authService;
        this.eventPublisher = eventPublisher;
        this.frontendBaseUrl = frontendBaseUrl;
    }

    // Returns a fresh token: the change invalidates every earlier one, including the
    // token this very request was made with.
    @Transactional
    public AuthResponse changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Kullanıcı bulunamadı"));
        // 400, not 401: the frontend treats 401 as an expired session and would sign the user out.
        if (!matches(request.currentPassword(), user)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mevcut şifre hatalı");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Yeni şifre mevcut şifreden farklı olmalı");
        }
        applyNewPassword(user, request.newPassword());
        return new AuthResponse(jwtService.generateToken(user), authService.getCurrentUser(userId));
    }

    // Silent for unknown, deactivated and recently served addresses: the caller always gets
    // the same answer, so the form does not reveal who has an account.
    @Transactional
    public void requestReset(String email) {
        User user = userRepository.findByEmail(email.trim().toLowerCase(Locale.ROOT))
                .filter(User::isEnabled)
                .orElse(null);
        Instant now = Instant.now();
        if (user == null || tokenRepository.existsByUserIdAndCreatedAtAfter(user.getId(), now.minus(RESEND_COOLDOWN))) {
            return;
        }

        String secret = newSecret();
        // Only the newest link works.
        tokenRepository.deleteAllByUserId(user.getId());
        tokenRepository.save(new PasswordResetToken(user, sha256(secret), now, now.plus(LINK_VALIDITY)));
        // After "#" the secret stays in the browser: it never reaches web server access logs.
        eventPublisher.publishEvent(new PasswordResetRequestedEvent(user.getId(), user.getEmail(),
                user.getFullName(), frontendBaseUrl + "/reset-password#token=" + secret));
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        User user = tokenRepository.findByTokenHash(sha256(request.token()))
                .filter(token -> !token.isExpiredAt(Instant.now()))
                .map(PasswordResetToken::getUser)
                .filter(User::isEnabled)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, INVALID_LINK));
        applyNewPassword(user, request.newPassword());
    }

    private void applyNewPassword(User user, String rawPassword) {
        if (rawPassword.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Şifre çok uzun");
        }
        user.changePassword(passwordEncoder.encode(rawPassword), Instant.now());
        tokenRepository.deleteAllByUserId(user.getId());
    }

    private boolean matches(String rawPassword, User user) {
        return rawPassword.getBytes(StandardCharsets.UTF_8).length <= BCRYPT_MAX_BYTES
                && passwordEncoder.matches(rawPassword, user.getPasswordHash());
    }

    private String newSecret() {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    // A fast hash is enough here, unlike for passwords: the input is 256 random bits,
    // which cannot be guessed, and it must be looked up by value.
    private static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }
}
