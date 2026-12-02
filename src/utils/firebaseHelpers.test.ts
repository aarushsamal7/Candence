import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatFirebaseAuthError,
  formatFirestoreActionError,
  isValidInviteCodeFormat,
  normalizeClockTime,
  normalizeDateKey,
  normalizeInviteCode,
} from './firebaseHelpers.ts';

describe('firebaseHelpers', () => {
  it('translates common Firebase Auth popup and iframe errors into clear guidance', () => {
    assert.match(
      formatFirebaseAuthError({ code: 'auth/popup-blocked', message: 'Firebase: Error (auth/popup-blocked).' }),
      /popup was blocked/i
    );
    assert.match(
      formatFirebaseAuthError(new Error('Firebase: Error (auth/unauthorized-domain).')),
      /not authorized/i
    );
    assert.match(
      formatFirebaseAuthError({ code: 'auth/operation-not-supported-in-this-environment' }),
      /new tab|cookies/i
    );
  });

  it('unwraps FirestoreErrorInfo JSON strings into readable messages', () => {
    const wrapped = new Error(
      JSON.stringify({
        error: 'Missing or insufficient permissions.',
        operationType: 'create',
        path: 'studyGroups/grp_1',
        authInfo: { userId: 'u1' },
      })
    );
    assert.match(formatFirestoreActionError(wrapped), /Permission denied/i);

    const quota = new Error('Quota exceeded for metric Free daily read units.');
    assert.match(formatFirestoreActionError(quota), /quota/i);
  });

  it('normalizes HH:MM times, YYYY-MM-DD dates, and invite codes to match Firestore rules', () => {
    assert.equal(normalizeClockTime('9:05'), '09:05');
    assert.equal(normalizeClockTime('18:30'), '18:30');
    assert.equal(normalizeClockTime('bad', '10:00'), '10:00');
    assert.equal(normalizeDateKey('2026-12-02', '2026-01-01'), '2026-12-02');
    assert.equal(normalizeDateKey('12/02/2026', '2026-01-01'), '2026-01-01');
    assert.equal(normalizeInviteCode(' ab-12 cd '), 'AB12CD');
    assert.equal(isValidInviteCodeFormat('AB12CD34'), true);
    assert.equal(isValidInviteCodeFormat('ABC'), false);
  });
});
