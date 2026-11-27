# Security Specification — SiteGuard Firestore Rules

## 1. Data Invariants
1. Default-deny catch-all at `/databases/{database}/documents/{document=**}` blocks every unmapped path.
2. User profiles (`/users/{userId}`) contain PII (`email`, `displayName`, `photoURL`) and are strictly readable, writable, and deletable ONLY by `request.auth.uid == userId` with `request.auth.token.email_verified == true`. No `list` on `/users` is allowed.
3. Inspection records (`/users/{userId}/inspections/{inspectionId}`) are scoped strictly to the owning verified user (`request.auth.uid == userId` and `uid == request.auth.uid`) and require the parent `/users/{userId}` document to exist on creation (Master Gate).
4. Document IDs (`userId`, `inspectionId`) must match `^[a-zA-Z0-9_\-]+$` and stay `<= 128` characters.
5. Profile `role` is restricted to the exact allowlist of job titles (`Safety Engineer`, `HSE Manager`, `Site Supervisor`, `Project Engineer`, `Healthcare Safety Officer`, `Auditor / Inspector`) — never arbitrary privilege strings.
6. Every string field enforces strict `.size()` bounds; every array (`compliantObservations`, `requiredPpe`, `hazards`) enforces bounded size and element type checks; `createdAt` and `updatedAt` enforce `request.time` server timestamp integrity (`createdAt` immutable on update).

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unauthenticated read/write** on `/users/uid123` -> `PERMISSION_DENIED`.
2. **Unverified email write** (`email_verified: false`) on `/users/uid123` -> `PERMISSION_DENIED`.
3. **Cross-user profile read/write** (`auth.uid = 'attacker'` targeting `/users/victim`) -> `PERMISSION_DENIED`.
4. **Users collection scraping** (`list /users`) -> `PERMISSION_DENIED`.
5. **Identity spoofing on create** (`uid: 'victim'` inside `/users/attacker`) -> `PERMISSION_DENIED`.
6. **Shadow / ghost field injection** (`isAdmin: true` or `tier: 'superadmin'` on profile or inspection) -> `PERMISSION_DENIED`.
7. **Arbitrary/escalated role string** (`role: 'SuperAdmin'` on profile) -> `PERMISSION_DENIED`.
8. **ID poisoning** (`inspectionId` > 128 chars or containing invalid symbols) -> `PERMISSION_DENIED`.
9. **Client-forged timestamps** (`createdAt` or `updatedAt` != `request.time`) -> `PERMISSION_DENIED`.
10. **Immutable field tampering on update** (mutating `uid` or `createdAt` on `/users/{userId}`) -> `PERMISSION_DENIED`.
11. **Oversized string / Denial of Wallet** (`siteZone` > 140 chars or `hazards.size() > 30`) -> `PERMISSION_DENIED`.
12. **Orphaned inspection write** (creating `/users/{userId}/inspections/{id}` before `/users/{userId}` exists, or mutating `id`/`uid`/`mode`/`reportCreatedAt` on hazard status update) -> `PERMISSION_DENIED`.
