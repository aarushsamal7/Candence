# Security Specification — Cadence Study Groups & Auth

## 1. Data Invariants
1. **Master Gate & Membership Isolation**: Shared schedules (`/studyGroups/{groupId}/sharedSchedules/{scheduleId}`) can only be read, created, updated, or deleted if the authenticated user exists in `/studyGroups/{groupId}/members/{request.auth.uid}` and the parent `/studyGroups/{groupId}` exists.
2. **PII Isolation**: User email addresses reside exclusively under `/users/{userId}` where `read` and `write` are strictly limited to `request.auth.uid == userId` and verified emails (`request.auth.token.email_verified == true`). No email addresses are ever stored in public `studyGroups`, `members`, `sharedSchedules`, or `groupInvites`.
3. **Zero Privilege Escalation**: A user joining a group at `/studyGroups/{groupId}/members/{memberId}` can only create a record with `memberId == request.auth.uid`, `uid == request.auth.uid`, and `role == 'member'` (unless they are the verified `ownerId` of the parent group, in which case `role == 'owner'`).
4. **Immutable Ownership & Timestamps**: `ownerId`, `authorId`, `groupId`, and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **No Blanket Reads / List Queries**: `groupInvites` forbids `list`; `studyGroups` only allows `list` where `resource.data.isPublic == true`.
6. **Zero-Plaintext Encrypted Diary Isolation**: `/users/{userId}/encryptedDiary/{entryId}` is readable and writable exclusively by `isOwner(userId)` with verified email, enforces `ownerId == userId == request.auth.uid`, validates bounded ciphertext payloads, and prevents list scraping by non-owners (`allow list: if isValidId(userId) && isOwner(userId) && resource.data.ownerId == request.auth.uid`).

## 2. Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on Profile**: Create `/users/victim_uid` while signed in as `attacker_uid` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Attempt any write with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Ghost Field Shadow Write**: Create `/studyGroups/g1` with extra `{ isVerified: true }` -> `PERMISSION_DENIED`.
4. **Self-Assigned Owner Role on Join**: Create `/studyGroups/g1/members/attacker_uid` with `{ role: 'owner' }` when group `ownerId != attacker_uid` -> `PERMISSION_DENIED`.
5. **Orphaned Shared Schedule**: Create `/studyGroups/nonexistent/sharedSchedules/s1` -> `PERMISSION_DENIED`.
6. **Non-Member Schedule Injection**: Create `/studyGroups/g1/sharedSchedules/s1` when `attacker_uid` is not in `members` -> `PERMISSION_DENIED`.
7. **Author Spoofing in Schedule**: Member creates schedule with `authorId: 'other_uid'` -> `PERMISSION_DENIED`.
8. **Cross-Member Delete**: Non-owner member attempts to delete another member's shared schedule -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Document path with 200-char ID or invalid characters (`$bad!id`) -> `PERMISSION_DENIED`.
10. **Denial-of-Wallet Giant String**: Shared schedule `title` with 5,000 characters -> `PERMISSION_DENIED`.
11. **Backdated Timestamp**: Create document with client-supplied `createdAt: new Date(0)` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Invite Scraping (`list`)**: `getDocs(collection(db, 'groupInvites'))` -> `PERMISSION_DENIED`.
