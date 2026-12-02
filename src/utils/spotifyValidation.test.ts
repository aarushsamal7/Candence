import test from 'node:test';
import assert from 'node:assert/strict';
import {
  diagnoseSpotifyCredentials,
  isValidSpotifyHexCredential,
  normalizeOAuthCredential,
} from './spotifyValidation';

test('normalizeOAuthCredential trims whitespace and wrapping quotes', () => {
  assert.equal(normalizeOAuthCredential('  "abcdef"  '), 'abcdef');
  assert.equal(normalizeOAuthCredential("'1234'"), '1234');
  assert.equal(normalizeOAuthCredential(undefined), '');
});

test('isValidSpotifyHexCredential accepts 32-char hex strings and rejects short/invalid IDs', () => {
  assert.equal(isValidSpotifyHexCredential('0123456789abcdef0123456789abcdef'), true);
  assert.equal(isValidSpotifyHexCredential('"0123456789ABCDEF0123456789ABCDEF"'), true);
  assert.equal(isValidSpotifyHexCredential('abcd'), false);
  assert.equal(isValidSpotifyHexCredential('MY_SPOTIFY_CLIENT_ID'), false);
});

test('diagnoseSpotifyCredentials reports clear reason for invalid 4-char Client ID', () => {
  const diag = diagnoseSpotifyCredentials('abcd', '0123456789abcdef0123456789abcdef');
  assert.equal(diag.configured, false);
  assert.equal(diag.clientIdLength, 4);
  assert.ok(diag.reason?.includes('32 hexadecimal characters'));

  const ok = diagnoseSpotifyCredentials(
    '0123456789abcdef0123456789abcdef',
    'fedcba9876543210fedcba9876543210'
  );
  assert.equal(ok.configured, true);
  assert.equal(ok.reason, null);
});
