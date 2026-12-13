# Security Specification & Payload-First TDD — SudanTube

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any collection or nested subcollection not explicitly declared in `firestore.rules` denies all `read` and `write` operations.
2. **Verified Administrator Boundary**: Admin authority is granted strictly to the bootstrapped verified owner (`h500341791@gmail.com` with `email_verified == true`) or a verified user whose UID or normalized lowercase email key exists in `/admins/{adminId}`. No custom auth claims are trusted.
3. **Public Catalog Scoping**: Unauthenticated visitors and non-admin signed-in users may read `/settings/main`, `/categories`, `/videoThumbnails/{videoId}` (by ID only), and only `/videos` documents where `resource.data.visible == true`.
4. **Hidden Video Isolation**: Unpublished videos (`visible == false`) cannot be retrieved via `get` or `list` by anyone except verified admins.
5. **Relational Integrity (No Orphan Records)**: Creating a `/videos/{videoId}` document requires `/categories/{incoming().categoryId}` to exist (via `existsAfter` to allow atomic seeding/restore batches). Creating or updating `/videoThumbnails/{videoId}` requires `/videos/{videoId}` to exist.
6. **Strict Schema & No Ghost Fields**: Every `create` verifies both `hasAll(...)` and `hasOnly(...)`; every `update` begins with `isValid[Entity](incoming())` and verifies `diff(existing()).affectedKeys().hasOnly(...)`.
7. **PII Isolation**: `/messages/{messageId}` (visitor contact details) and `/admins/{adminId}` (admin emails) deny all `get` and `list` access to non-admins.
8. **Safe Media & YouTube URLs**: `youtubeId` must match `^[a-zA-Z0-9_\-]{11}$`, `youtubeUrl` must match `^https://www\.youtube\.com/watch\?v=[a-zA-Z0-9_\-]{11}$`, `customThumbnail` blocks `javascript:`, `vbscript:`, `data:text/html`, and `data:image/svg+xml`, and `/videoThumbnails/{videoId}.dataUrl` accepts only base64 `jpeg|jpg|png|webp` up to `300,000` characters.
9. **Path Variable Hardening**: Every single-document operation validates the document ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars, and <= 64 chars for entity IDs where mirrored in `data.id`).
10. **Temporal Integrity & Immutability**: All `createdAt` and `updatedAt` timestamps equal `request.time`. On updates, `id` and `createdAt` remain strictly equal to `existing()`.
11. **Bounded Arrays**: `ContactMessage.replies` is forced empty on public creation and strictly bounded to `<= 50` validated reply maps on admin updates. `SiteSettings.heroSliderIds` is strictly bounded to `<= 10` valid short IDs.
12. **Self-Lockout Guard**: Admins cannot delete their own `/admins/{adminId}` document.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof**: Caller with `{ email: "h500341791@gmail.com", email_verified: false }` calls `get /admins/any` -> **PERMISSION_DENIED**.
2. **Self-Assigned Admin Escalation**: Regular verified user attempts `create /admins/<their-uid>` with `{ role: "مدير عام" }` -> **PERMISSION_DENIED**.
3. **Ghost / Shadow Field Injection**: Admin attempts `create /categories/cat-x` including extra field `isSuper: true` -> **PERMISSION_DENIED**.
4. **Value Poisoning on Video Update**: Admin attempts `update /videos/vid-1` setting `title` to a 500-character string or `order: "first"` -> **PERMISSION_DENIED**.
5. **Hidden Video Read Bypass**: Public caller calls `get /videos/vid-hidden` or unscoped `list /videos` where `visible == false` -> **PERMISSION_DENIED**.
6. **PII Blanket Read on Messages**: Signed-in non-admin user calls `list /messages` or `get /messages/msg-1` -> **PERMISSION_DENIED**.
7. **PII Blanket Read on Admins**: Signed-in non-admin user calls `list /admins` or `get /admins/owner` -> **PERMISSION_DENIED**.
8. **SVG / Script URL Injection in Thumbnail**: Admin sets `customThumbnail: "javascript:alert(1)"` or uploads `dataUrl: "data:image/svg+xml;base64,PHN2Zz4="` -> **PERMISSION_DENIED**.
9. **Path Variable ID Poisoning**: Caller calls `create /messages/../../etc/passwd` or a 200-character document ID -> **PERMISSION_DENIED**.
10. **Client-Forged Timestamp / Immutable Tampering**: Public contact creation with `createdAt: "2020-01-01T00:00:00Z"` (not `request.time`), or update mutating `existing().createdAt` -> **PERMISSION_DENIED**.
11. **Orphan Video Creation**: Admin creates `/videos/vid-orphan` referencing nonexistent `categoryId: "cat-does-not-exist"` -> **PERMISSION_DENIED**.
12. **Contact Message State Forgery**: Public visitor submits `/messages/msg-1` with `read: true`, `archived: true`, or pre-populated `replies: [{ by: "admin", text: "ok", at: "now" }]` -> **PERMISSION_DENIED**.

## 3. Relationship Map
- `/settings/main`: Singleton document owned by verified admins (public single-doc read).
- `/categories/{categoryId}`: Parent taxonomy owned by verified admins (public catalog read).
- `/videos/{videoId}`: References `/categories/{categoryId}` via `categoryId` (`existsAfter` check on create).
- `/videoThumbnails/{videoId}`: 1:1 companion document to `/videos/{videoId}` storing optional compressed raster image bytes (`existsAfter` check on write; single-doc `get` only).
- `/playlists/{playlistDocId}`: Full YouTube playlist entries referencing `/categories/{categoryId}` (`existsAfter` check on create).
- `/playlistThumbnails/{playlistDocId}`: 1:1 companion document to `/playlists/{playlistDocId}` storing optional compressed raster image bytes (`existsAfter` check on write; single-doc `get` only).
- `/messages/{messageId}`: Inbound visitor messages containing PII (public constrained `create`, verified-admin-only `read`/`update`/`delete`).
- `/guestbook/{entryId}`: Public visitor guestbook comments without contact PII (public constrained `create`/`read`, immutable `update`, automatic deletion permitted strictly once `createdAt + 7d <= request.time` or by verified admins).
- `/admins/{adminId}`: Root RBAC trust registry alongside bootstrapped verified owner email (verified-admin-only `read`/`write`, self-delete blocked).
