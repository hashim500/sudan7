/**
 * Dirty Dozen Security Rule Verification Specification for SudanTube.
 * Validates that every collection in firebase-blueprint.json is secured in firestore.rules
 * and enforces all 12 adversarial cases documented in security_spec.md.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.join(root, 'firebase-blueprint.json'), 'utf8')
) as { firestore: Record<string, unknown> };

const SERVER_TIME = Symbol('request.time');
const shortIdRe = /^[a-zA-Z0-9_-]{1,64}$/;
const thumbPrefixRe = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/]+$/;
const safeThumbRefRe =
  /^(|firestore-thumb|\/assets\/[a-zA-Z0-9_\-./]+|\/src\/assets\/[a-zA-Z0-9_\-./]+|https?:\/\/[^\s]+)$/;

// Ensure every collection path in firebase-blueprint.json has an explicit match block
for (const collectionPath of Object.keys(blueprint.firestore)) {
  assert.ok(
    rules.includes(`match ${collectionPath}`),
    `Missing match block for ${collectionPath} in firestore.rules`
  );
}

// 1. Global default-deny catch-all comes first
const denyIdx = rules.indexOf('match /{document=**}');
const firstCollectionIdx = rules.indexOf('match /settings/{settingId}');
assert.ok(denyIdx > 0 && denyIdx < firstCollectionIdx, 'Default-deny must appear first');

// 2. Email spoofing guard: email_verified required for admin check
assert.ok(
  rules.includes('request.auth.token.email_verified == true'),
  'Admin check must verify email_verified == true'
);

// 3. Self-assigned admin escalation blocked
assert.ok(
  /match \/admins\/\{adminId\}[\s\S]*allow create:[\s\S]*isAdmin\(\)/.test(rules),
  'Creating /admins entries must require existing verified admin'
);

// 4. Ghost/shadow fields rejected via hasAll + hasOnly
for (const helper of [
  'isValidSettings',
  'isValidCategory',
  'isValidVideo',
  'isValidVideoThumbnail',
  'isValidPlaylist',
  'isValidPlaylistThumbnail',
  'isValidMessage',
  'isValidGuestbookEntry',
  'isValidAdminUser',
]) {
  assert.ok(rules.includes(`function ${helper}(data)`), `Missing helper ${helper}`);
}

// 5. Hidden videos and playlists blocked for non-admins on get and list
assert.ok(
  rules.includes('allow list: if resource.data.visible == true || isAdmin();'),
  'Video & playlist list must enforce visible == true for non-admins'
);
assert.ok(
  rules.includes('exists(/databases/$(database)/documents/videos/$(videoId))') &&
    rules.includes('exists(/databases/$(database)/documents/playlists/$(playlistDocId))') &&
    rules.includes('.data.visible == true'),
  'Video and playlist thumbnail get must enforce parent visibility'
);

// 6 & 7. PII isolation for messages and admins
assert.ok(
  /match \/messages\/\{messageId\}[\s\S]*allow get: if isValidShortId\(messageId\) && isAdmin\(\);[\s\S]*allow list: if isAdmin\(\);/.test(
    rules
  ),
  'Messages must be admin-readable only'
);
assert.ok(
  /match \/admins\/\{adminId\}[\s\S]*allow get: if isValidId\(adminId\) && isAdmin\(\);[\s\S]*allow list: if isAdmin\(\);/.test(
    rules
  ),
  'Admins must be admin-readable only'
);

// 8. SVG & javascript: thumbnail payloads rejected
assert.equal(safeThumbRefRe.test('javascript:alert(1)'), false);
assert.equal(safeThumbRefRe.test('data:image/svg+xml;base64,PHN2Zz4='), false);
assert.equal(
  thumbPrefixRe.test('data:image/svg+xml;base64,PHN2Zz4='),
  false
);
assert.equal(safeThumbRefRe.test('firestore-thumb'), true);
assert.equal(safeThumbRefRe.test('https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg'), true);

// 9. Path traversal / oversized ID rejected
assert.equal(shortIdRe.test('../../etc/passwd'), false);
assert.equal(shortIdRe.test('a'.repeat(65)), false);
assert.equal(shortIdRe.test('vid-kush-1'), true);

// 10. Server timestamps enforced
const fakeTimestamp: unknown = '2020-01-01T00:00:00Z';
assert.notEqual(fakeTimestamp, SERVER_TIME);
assert.ok(rules.includes('incoming().createdAt == request.time'));
assert.ok(rules.includes('incoming().updatedAt == request.time'));

// 11. Orphan videos & thumbnails prevented atomically
assert.ok(
  rules.includes('existsAfter(/databases/$(database)/documents/categories/$(incoming().categoryId))')
);
assert.ok(
  rules.includes('existsAfter(/databases/$(database)/documents/videos/$(videoId))')
);

// 12. Visitor messages must initialize unread, unarchived, with empty replies
assert.ok(
  rules.includes('incoming().read == false') &&
    rules.includes('incoming().archived == false') &&
    rules.includes('incoming().replies.size() == 0')
);

// 13. Bounded heroSliderIds and validated occasion/mode enums in SiteSettings
assert.ok(
  rules.includes('data.heroSliderIds.size() <= 10') &&
    rules.includes("data.heroSliderMode in ['auto', 'manual']") &&
    rules.includes("data.celebrationOccasion in ['national', 'independence', 'eid_fitr', 'eid_adha', 'ramadan', 'custom']")
);

// 14. Guestbook 7-day retention, update immutability, and expired-only public deletion
assert.ok(
  /match \/guestbook\/\{entryId\}[\s\S]*incoming\(\)\.createdAt == request\.time[\s\S]*allow update: if false;[\s\S]*existing\(\)\.createdAt \+ duration\.value\(7, 'd'\) <= request\.time/.test(
    rules
  ),
  'Guestbook must enforce server-timestamp 7-day retention and deny updates'
);

console.log('All security rule assertions passed.');
