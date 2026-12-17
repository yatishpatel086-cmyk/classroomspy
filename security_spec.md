# Security Specification: Bhikhapura Primary School Smart Classroom AI

## 1. Data Invariants
1. **Identity Integrity**: Every document in `classroomSettings`, `cameras`, `classroomAlerts`, `dailySummaries`, and `announcementLogs` MUST carry `teacherId == request.auth.uid`, and `users/{userId}` MUST carry `uid == userId == request.auth.uid`.
2. **No Self-Assigned Privilege Escalation**: Regular users registering in `users/{userId}` MUST have `role == 'teacher'`. Only a verified admin can elevate a user to `'admin'`.
3. **Strict Email Verification**: All read/write operations on teacher data require `request.auth.token.email_verified == true`.
4. **Master Gate on Subcollections**: Access to `/classroomSettings/{teacherId}/cameras/{cameraId}` verifies parent existence and ownership (`get(/databases/$(database)/documents/classroomSettings/$(teacherId)).data.teacherId == request.auth.uid`).
5. **Terminal State Locking on Alerts**: Once a `classroomAlerts/{alertId}` document reaches `'verified'` or `'dismissed'`, non-admin updates are strictly rejected.
6. **Child Safety & Privacy**: No biometric identifiers, student names, video frames, or audio blobs are permitted in Firestore schemas; strict key allowlists (`hasOnly`) reject unexpected fields.
7. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`, and `createdAt` and `teacherId` are immutable on update.
8. **Secure List Queries**: Every `allow list` rule enforces `resource.data.teacherId == request.auth.uid || isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Spoofed Teacher ID on Alert Creation**: `{ teacherId: "other_teacher_uid", ... }` -> PERMISSION_DENIED.
2. **Self-Assigned Admin Role**: Creating `users/{uid}` with `{ role: "admin" }` by a non-admin -> PERMISSION_DENIED.
3. **Shadow Ghost Field Injection**: Creating `classroomSettings/{uid}` with extra field `{ isSuperUser: true }` -> PERMISSION_DENIED.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` attempting `classroomAlerts` create -> PERMISSION_DENIED.
5. **Terminal State Bypass**: Updating a `classroomAlerts/{alertId}` whose `verificationStatus` is already `'verified'` back to `'pending_verification'` -> PERMISSION_DENIED.
6. **Unbounded String Poisoning**: Sending a 5,000-character `summary` in `classroomAlerts` -> PERMISSION_DENIED.
7. **Invalid Path ID Injection**: Using a 200-char or symbol-laden `{alertId}` like `bad$id/..` -> PERMISSION_DENIED.
8. **Client-Forged Timestamp**: Sending `createdAt: new Date("2020-01-01")` instead of `serverTimestamp()` -> PERMISSION_DENIED.
9. **Immutable Owner Tampering**: Updating `classroomSettings/{uid}` and changing `teacherId` -> PERMISSION_DENIED.
10. **Blanket List Scraping**: Querying `classroomAlerts` without `where('teacherId', '==', uid)` -> PERMISSION_DENIED.
11. **PII / Profile Cross-Read**: Teacher A calling `get` on `/users/{teacherB_uid}` -> PERMISSION_DENIED.
12. **Unapproved Announcement Bypass**: Logging `announcementLogs` with `approvedByTeacher: false` -> PERMISSION_DENIED.
