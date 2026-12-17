/**
 * Adversarial "Dirty Dozen" Security Rules Test Suite Reference
 * Verifies that Firestore rules reject all 12 privilege escalation,
 * schema poisoning, identity spoofing, and terminal-state bypass payloads.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    id: 1,
    name: 'Spoofed Teacher ID on Alert Creation',
    collection: 'classroomAlerts/alert_1',
    payload: { teacherId: 'victim_teacher_uid', alertType: 'handRaised' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-Assigned Admin Role',
    collection: 'users/attacker_uid',
    payload: { uid: 'attacker_uid', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Ghost Field Injection',
    collection: 'classroomSettings/attacker_uid',
    payload: { teacherId: 'attacker_uid', isSuperUser: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    collection: 'classroomAlerts/alert_2',
    auth: { uid: 'u1', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Terminal State Bypass',
    collection: 'classroomAlerts/verified_alert',
    payload: { verificationStatus: 'pending_verification' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unbounded String Poisoning',
    collection: 'classroomAlerts/alert_3',
    payload: { summary: 'x'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Invalid Path ID Injection',
    collection: 'classroomAlerts/bad$id',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-Forged Timestamp',
    collection: 'classroomSettings/u1',
    payload: { createdAt: new Date('2020-01-01T00:00:00Z') },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable Owner Tampering',
    collection: 'classroomSettings/u1',
    payload: { teacherId: 'other_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Blanket List Scraping',
    collection: 'classroomAlerts',
    query: 'unfiltered_collection_list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'PII / Profile Cross-Read',
    collection: 'users/other_teacher_uid',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unapproved Announcement Bypass',
    collection: 'announcementLogs/log_1',
    payload: { approvedByTeacher: false },
    expected: 'PERMISSION_DENIED',
  },
] as const;
