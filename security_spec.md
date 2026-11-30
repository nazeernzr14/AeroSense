# BreatheWise AI — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **PII Isolation (`/users/{userId}`)**: User profiles contain private `email`, home `locationName`, coordinates, and household vulnerability preferences. Only the authenticated owner (`request.auth.uid == userId`) or a verified admin may read or write `/users/{userId}` and its subcollections (`/plans/{planId}`, `/chat_messages/{messageId}`). Blanket `list` on `/users` is strictly denied.
2. **Subcollection Ownership Sync**: Every document under `/users/{userId}/plans/{planId}` and `/users/{userId}/chat_messages/{messageId}` must have `data.uid == userId == request.auth.uid`.
3. **Zero-PII Public Reports (`/community_reports/{reportId}`)**: Publicly readable reports strictly forbid any `email`, `phone`, or shadow fields via `keys().hasOnly(...)`. Only verified signed-in users may create reports, `reporterUid` must equal `request.auth.uid`, initial `status` must be `'reported'`, `confirmationsCount == 1`, and `flaggedCount == 0`.
4. **Tiered Updates & Terminal Locking**:
   - Reporters can edit their own report's `title`, `description`, `category`, `locationLabel`, or `photoUrl` only while `status != 'resolved'`.
   - Any verified signed-in user can increment `confirmationsCount` by `+1` or `flaggedCount` by `+1` (no arbitrary jumps or decrements) while `status != 'resolved'`.
   - Only verified admins can transition report `status` (`reported` -> `under_review` -> `verified` -> `resolved`) or modify a resolved report.
5. **Temporal Integrity & Size Bounds**: Every string has an explicit `.size()` bound, every ID matches `^[a-zA-Z0-9_\-]+$`, `createdAt == request.time` on create and is immutable on update, and `updatedAt == request.time` on write.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **PII Cross-Read**: User B calls `get(/users/userA)` -> DENIED.
2. **User Directory Scrape**: User A calls `list(/users)` -> DENIED.
3. **Shadow Role Escalation**: User A creates `/users/userA` with extra field `isAdmin: true` -> DENIED (`hasOnly`).
4. **UID Spoofing on Plan**: User A creates `/users/userA/plans/2026-11-29` with `uid: "userB"` -> DENIED.
5. **ID Poisoning**: User A writes `/community_reports/<200-char-invalid-id>` -> DENIED (`isValidId`).
6. **PII Leak in Community Report**: User A creates `/community_reports/r1` with `reporterEmail: "a@b.com"` -> DENIED (`hasOnly`).
7. **Unverified Email Write**: Auth token with `email_verified: false` attempts report create -> DENIED.
8. **Fake Initial Verified Status**: User A creates report with `status: "verified"` -> DENIED.
9. **Upvote Inflation**: User B updates report `confirmationsCount` from `1` to `9999` -> DENIED.
10. **Terminal State Tampering**: User A edits report description after `status == "resolved"` -> DENIED.
11. **Backdated Timestamp**: User A creates report with client timestamp instead of `request.time` -> DENIED.
12. **Resource Exhaustion String**: User A submits a 50KB `description` string -> DENIED (`.size() <= 1000`).
