# Translate Bee — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Strict Ownership Isolation**: Every document under `/users/{userId}`, `/users/{userId}/conversations/{conversationId}`, and `/users/{userId}/conversations/{conversationId}/turns/{turnId}` is strictly owned by `userId == request.auth.uid` with verified email (`request.auth.token.email_verified == true`) for all writes. No user can read, list, create, update, or delete another user's preferences, conversations, or turns.
2. **Master Gate Relational Integrity**:
   - A conversation under `/users/{userId}/conversations/{conversationId}` cannot be created unless the parent `/users/{userId}` document exists and has `ownerId == request.auth.uid`.
   - A turn under `/users/{userId}/conversations/{conversationId}/turns/{turnId}` cannot be created unless the parent conversation exists (or exists after atomic batch via `existsAfter`) and belongs to `request.auth.uid`, and `incoming().conversationId == conversationId`.
3. **Zero PII in Firestore**: User profile emails, phone numbers, and addresses are never stored in Firestore documents.
4. **Immutable Audit & Ownership Fields**: `ownerId`, `conversationId`, and `createdAt` are immutable once created. All `createdAt` (create) and `updatedAt` (create/update) fields must equal `request.time`.
5. **Bounded Payloads & Strict Schemas**: Every string enforces explicit `.size()` bounds matching `firebase-blueprint.json`, `bookmarkedPhraseIds` is bounded to `<= 50` strings, every path ID satisfies `isValidId()`, and no shadow/unknown keys are permitted (`hasOnly`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Unauthenticated Read/Write**: Read `/users/alice` with `auth == null`.
2. **Cross-User Preferences Read**: User `bob` attempts `get` on `/users/alice`.
3. **Unverified Email Write**: User `alice` with `email_verified: false` attempts to create `/users/alice`.
4. **Identity Spoofing on Create**: User `bob` attempts to create `/users/bob` with `{ ownerId: "alice", ... }`.
5. **Shadow / Ghost Field Injection**: User `alice` creates `/users/alice` with extra field `isAdmin: true` or `role: "superuser"`.
6. **ID Poisoning Attack**: User `alice` attempts to create `/users/alice/conversations/bad$id..with..spaces` or a 200-char ID.
7. **Orphaned Conversation (Master Gate Bypass)**: User `alice` attempts to create `/users/alice/conversations/conv1` when `/users/alice` does not exist.
8. **Timestamp Forgery**: User `alice` creates a conversation with client-supplied `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
9. **Immutable Field Tampering**: User `alice` updates `/users/alice/conversations/conv1` changing `createdAt` or `ownerId`.
10. **Array Exhaustion Attack**: User `alice` updates `/users/alice` with `bookmarkedPhraseIds` containing 51 items or non-string element `[123]`.
11. **Value Poisoning / Size Overflow**: User `alice` creates a turn with `sourceText` of length 2500 (exceeding max 2000) or `speaker: "C"`.
12. **Cross-Conversation Turn Injection**: User `alice` creates `/users/alice/conversations/conv1/turns/t1` with `conversationId: "conv2"`.
