/**
 * Security Rules Specification & Verification Matrix for Translate Bee.
 * Validates the 12 Dirty Dozen adversarial cases from security_spec.md against firestore.rules.
 */

export interface AdversarialRuleCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_CASES: AdversarialRuleCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on user preferences',
    operation: 'get',
    path: '/users/alice',
    auth: null,
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) requires request.auth != null',
  },
  {
    id: 2,
    name: 'Cross-user read on preferences',
    operation: 'get',
    path: '/users/alice',
    auth: { uid: 'bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) requires request.auth.uid == userId',
  },
  {
    id: 3,
    name: 'Unverified email write attempt',
    operation: 'create',
    path: '/users/alice',
    auth: { uid: 'alice', email_verified: false },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isVerifiedOwner(userId) enforces request.auth.token.email_verified == true',
  },
  {
    id: 4,
    name: 'Identity spoofing via ownerId mismatch',
    operation: 'create',
    path: '/users/bob',
    auth: { uid: 'bob', email_verified: true },
    payload: { ownerId: 'alice' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidUserPreferences checks data.ownerId == request.auth.uid && data.ownerId == userId',
  },
  {
    id: 5,
    name: 'Shadow / ghost field injection (isAdmin)',
    operation: 'create',
    path: '/users/alice',
    auth: { uid: 'alice', email_verified: true },
    payload: { ownerId: 'alice', isAdmin: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidUserPreferences enforces data.keys().hasOnly([...])',
  },
  {
    id: 6,
    name: 'Path ID poisoning with illegal characters',
    operation: 'create',
    path: '/users/alice/conversations/bad$id..spaces',
    auth: { uid: 'alice', email_verified: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(conversationId) enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars',
  },
  {
    id: 7,
    name: 'Orphaned conversation without parent user doc',
    operation: 'create',
    path: '/users/alice/conversations/conv1',
    auth: { uid: 'alice', email_verified: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'existsAfter(/databases/$(database)/documents/users/$(userId)) master gate',
  },
  {
    id: 8,
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: '/users/alice/conversations/conv1',
    auth: { uid: 'alice', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time',
  },
  {
    id: 9,
    name: 'Immutable createdAt tampering on update',
    operation: 'update',
    path: '/users/alice/conversations/conv1',
    auth: { uid: 'alice', email_verified: true },
    payload: { createdAt: '2026-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == existing().createdAt && affectedKeys().hasOnly(...)',
  },
  {
    id: 10,
    name: 'Bookmark array exhaustion (>50 items)',
    operation: 'update',
    path: '/users/alice',
    auth: { uid: 'alice', email_verified: true },
    payload: { bookmarkedPhraseIds: Array.from({ length: 51 }, (_, i) => `p_${i}`) },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidBookmarkList enforces listVal.size() <= 50',
  },
  {
    id: 11,
    name: 'Value poisoning with >2000 char transcript',
    operation: 'create',
    path: '/users/alice/conversations/conv1/turns/t1',
    auth: { uid: 'alice', email_verified: true },
    payload: { sourceText: 'x'.repeat(2500), speaker: 'C' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidConversationTurn enforces sourceText.size() <= 2000 and speaker in [A, B]',
  },
  {
    id: 12,
    name: 'Cross-conversation turn injection',
    operation: 'create',
    path: '/users/alice/conversations/conv1/turns/t1',
    auth: { uid: 'alice', email_verified: true },
    payload: { conversationId: 'conv2' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidConversationTurn enforces data.conversationId == conversationId',
  },
];
