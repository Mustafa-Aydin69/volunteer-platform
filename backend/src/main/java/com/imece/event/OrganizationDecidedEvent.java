package com.imece.event;

// Published when the admin approves or rejects an organization account. The mail goes to the
// organization's user; rejectionReason is null for approvals and reasonless rejections.
public record OrganizationDecidedEvent(
        Long userId,
        String email,
        String contactName,
        String organizationName,
        boolean approved,
        String rejectionReason
) {
}
