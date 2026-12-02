# Happy Farm — Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: All paths not explicitly matched (`match /{document=**}`) deny read and write access.
2. **Verified Google Identity**: Every authenticated read/write requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Strict Owner Isolation & PII Split**:
   - `/users/{userId}` stores only safe profile fields (`uid`, `displayName`, `photoURL`, `farmName`, `createdAt`, `updatedAt`). No `email` field is allowed here.
   - `/users/{userId}/private/info` holds PII (`email`) and is readable/writable strictly by `request.auth.uid == userId`.
   - `/users/{userId}/farm/save` stores the player's Happy Farm state (`ownerUid == request.auth.uid`) and enforces a Master Gate check via `get(/databases/$(database)/documents/users/$(userId))`.
4. **No Blanket List / Enumeration**: `allow list` is explicitly `false` on `users`, `private`, and `farm`.
5. **No JSON Strings & Bounded Structures**: Farm save uses native Firestore Maps and bounded Lists (`pets <= 80`, `plots <= 16`, `pens <= 10`, `incubators <= 8`, `equippedPetUids <= 3`, `claimHistory <= 25`, `hatchHistory <= 30`, `processedActionIds <= 40`).
6. **Temporal Integrity & Immortality**: `createdAt == request.time` on create and is immutable on update; `updatedAt == request.time` on both create and update; `uid` and `ownerUid` are immutable.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Unauthenticated client attempts `get(/users/alice)` -> `PERMISSION_DENIED`.
2. **Unverified Email Token**: Authenticated user with `email_verified: false` attempts `set(/users/alice)` -> `PERMISSION_DENIED`.
3. **Cross-User Profile Spoof**: Authenticated `bob` writes `/users/bob` with `uid: "alice"` -> `PERMISSION_DENIED`.
4. **Cross-User Farm Access**: Authenticated `bob` reads or writes `/users/alice/farm/save` -> `PERMISSION_DENIED`.
5. **PII Leak Attempt**: Authenticated `bob` attempts `get(/users/alice/private/info)` -> `PERMISSION_DENIED`.
6. **PII Injection on Profile**: `alice` attempts to write `email` inside `/users/alice` -> `PERMISSION_DENIED` (blocked by `hasOnly`).
7. **Shadow Ghost Field**: `alice` writes `/users/alice` or `/users/alice/farm/save` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
8. **Path Variable Poisoning**: Request uses invalid docId (`users/alice$bad` or >128 chars) -> `PERMISSION_DENIED` (blocked by `isValidId`).
9. **Resource Exhaustion String**: `alice` sets `displayName` or `farmName` to a 5,000-character string -> `PERMISSION_DENIED` (blocked by `.size() <= 80`).
10. **Unbounded Array / List Poisoning**: `alice` sets `equippedPetUids` to 10 items (max 3) or `[123]` instead of strings -> `PERMISSION_DENIED`.
11. **Client Timestamp Tampering**: `alice` supplies an arbitrary past `createdAt` or `updatedAt` instead of `request.time`, or tries to mutate `createdAt` on update -> `PERMISSION_DENIED`.
12. **Orphaned Farm Write**: `alice` creates `/users/alice/farm/save` before `/users/alice` exists or to a `farmDocId != "save"` -> `PERMISSION_DENIED`.
