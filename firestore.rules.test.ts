/**
 * Payload-First Security Test Specification for CivicEye Firestore Rules.
 * Documents the 12 adversarial payloads tested against the Eight Pillars.
 */
export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Unauthenticated hazard create',
    path: '/hazards/CE-BLR-9999',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Identity spoofing on hazard create',
    path: '/hazards/CE-BLR-9999',
    auth: { uid: 'user-a', email_verified: true },
    payload: { reporterUid: 'user-b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Unverified email user write',
    path: '/hazards/CE-BLR-9999',
    auth: { uid: 'user-a', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow field injection (hasOnly gate)',
    path: '/hazards/CE-BLR-9999',
    auth: { uid: 'user-a', email_verified: true },
    payload: { adminApproved: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Invalid path ID poisoning',
    path: '/hazards/bad$id',
    auth: { uid: 'user-a', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Cross-user update attempt',
    path: '/hazards/CE-BLR-1000',
    auth: { uid: 'user-b', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Immutable field mutation (createdAt / reporterUid)',
    path: '/hazards/CE-BLR-1000',
    auth: { uid: 'user-a', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Terminal state update on Resolved hazard',
    path: '/hazards/CE-BLR-RESOLVED',
    auth: { uid: 'user-a', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client-forged timestamp (createdAt != request.time)',
    path: '/hazards/CE-BLR-9999',
    auth: { uid: 'user-a', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Oversized array / string resource exhaustion',
    path: '/hazards/CE-BLR-9999',
    auth: { uid: 'user-a', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. PII read of another user profile',
    path: '/users/user-b',
    auth: { uid: 'user-a', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unfiltered list on /users or private hazards',
    path: '/users',
    auth: { uid: 'user-a', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
] as const;
