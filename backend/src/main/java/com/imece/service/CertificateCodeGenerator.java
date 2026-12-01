package com.imece.service;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

// Codes like IMC-7F3K9Q. They are read aloud and typed by hand, so 0/O and 1/I are left out:
// 8 digits + 24 letters = 32 symbols, 32^6 ≈ 1 billion codes. SecureRandom makes the next code
// unpredictable, so nobody can guess a valid certificate from one they have seen.
@Component
public class CertificateCodeGenerator {

    private static final String PREFIX = "IMC-";
    private static final String ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final int LENGTH = 6;

    private final SecureRandom random = new SecureRandom();

    // Does not check uniqueness; the caller asks the database and retries on a clash.
    public String generate() {
        StringBuilder code = new StringBuilder(PREFIX);
        for (int i = 0; i < LENGTH; i++) {
            code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }
}
