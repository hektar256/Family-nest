# Family Nest Security Specification

## Data Invariants
1. Every document inside `/users/{uid}/**` (including diary, weightEntries, meals, personalTasks, notifications, workouts, programme) is strictly isolated to `request.auth.uid == uid`.
2. User PII (`email`) resides solely in `/users/{uid}`. Family member docs inside `/families/{familyId}/members/{memberUid}` contain zero email PII.
3. Access to any `/families/{familyId}/**` subcollection requires active membership via `/families/{familyId}/members/{request.auth.uid}` (Master Gate).
4. Document IDs are validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, length <= 128).
5. All strings, arrays, and maps enforce strict size bounds and allowed keys.
6. Only verified authenticated users (`request.auth.token.email_verified == true`) can create/update/delete documents.
7. Timestamps (`createdAt`, `updatedAt`) are verified against `request.time`.
8. Non-owners cannot forge `uploadedBy`, `ownerId`, `createdBy`, or `memberId`.
9. Invite codes cannot be listed globally (`/inviteCodes` allows `get` only by exact code, never `list`).
10. Joining a family requires a valid `pending` invite code document referencing that `familyId`.
11. Family admins can manage member roles/permissions; regular members cannot self-promote to `admin`.
12. Memory viewers can only create/update their own viewer log document (`viewerUid == request.auth.uid`).

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read on `/users/{uid}` -> DENIED
2. Cross-user read on `/users/{victimUid}/diary/{entryId}` -> DENIED
3. Cross-user write on `/users/{victimUid}/weightEntries/{entryId}` -> DENIED
4. Non-member read/list on `/families/{familyId}/memories` -> DENIED
5. Blanket list on `/inviteCodes` -> DENIED
6. Shadow field (`isAdmin: true`) injected on `/users/{uid}` create -> DENIED
7. Self-promotion (`role: 'admin'`) on `/families/{familyId}/members/{uid}` update by regular member -> DENIED
8. Forged `uploadedBy` pointing to another UID on memory creation -> DENIED
9. Oversized 10KB caption or invalid document ID (`../../../bad`) -> DENIED
10. Client-forged `createdAt` timestamp not equal to `request.time` -> DENIED
11. Forged viewer doc where `viewerUid != request.auth.uid` -> DENIED
12. Cross-family delete on `/families/{familyId}/tasks/{taskId}` by non-member -> DENIED
