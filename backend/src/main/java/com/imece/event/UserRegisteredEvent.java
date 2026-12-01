package com.imece.event;

import com.imece.entity.enums.Role;

// Published by AuthService after a new account is saved. Plain values only: the listener runs
// on another thread after the transaction, where lazy entity fields can no longer be loaded.
// organizationName is null for volunteers.
public record UserRegisteredEvent(
        Long userId,
        String email,
        String fullName,
        Role role,
        String organizationName
) {
}
