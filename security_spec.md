# CivicEye Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` contains user email and display name and is strictly isolated to the owning verified UID (`request.auth.uid == userId`). `list` access on `/users` is denied.
2. **Self-Assigned Role Prevention**: Users may only register with `role == 'citizen'` and cannot escalate privileges on create or update.
3. **Public Civic Hazard Map**: `/hazards/{hazardId}` stores street-level civic infrastructure reports without user email/phone PII. Unauthenticated and authenticated users may `list` only documents where `resource.data.isPublic == true`.
4. **Verified Ownership & Anti-Shadow-Write**: Only signed-in, email-verified users can create or update `/hazards/{hazardId}`, with `reporterUid == request.auth.uid`, strict key allowlists (`hasAll` + `hasOnly`), bounded string/array lengths, server timestamps (`request.time`), immutable `reporterUid`/`createdAt`, and terminal state locking once `status == 'Resolved'`.

## 2. "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/hazards/CE-BLR-9999`.
2. Verified user creating `/hazards/CE-BLR-9999` with `reporterUid` spoofed to another user's UID.
3. Unverified email user (`email_verified: false`) creating a hazard report.
4. Payload including shadow field `adminApproved: true` on hazard create.
5. Payload including malformed/oversized `hazardId` (`a`.repeat(200) or `$bad/id`).
6. Non-owner attempting to update or delete another citizen's hazard report.
7. Owner attempting to mutate immutable `reporterUid` or `createdAt` on update.
8. Owner attempting to update a hazard whose existing `status` is `'Resolved'` (terminal lock).
9. Payload with client-forged `createdAt` timestamp not equal to `request.time`.
10. Payload with oversized `physicalObservations` array (`> 6` items) or `citizenNotes` (`> 500` chars).
11. Signed-in non-owner attempting to `get` `/users/otherUserId` (PII read test).
12. User attempting `list` query on `/users` or `/hazards` without `isPublic == true` filter.
