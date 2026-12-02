import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVerifiedArchiveManifest,
  verifyArchiveManifestChecksum,
} from './omniaUniverse.ts';
import {
  createPassphraseVerifier,
  decryptBytesWithKey,
  decryptJSONWithPassphrase,
  decryptStringWithKey,
  deriveAesKey,
  encryptBytesWithKey,
  encryptJSONWithPassphrase,
  encryptStringWithKey,
  sha256Hex,
  verifyPassphrase,
} from './omniaCrypto.ts';

test('PBKDF2 + AES-GCM-256 encrypts and decrypts JSON payloads cleanly and rejects wrong passphrases', async () => {
  const secret = { title: 'Passport & Keys', code: '9981-ALPHA' };
  const envelope = await encryptJSONWithPassphrase('CorrectHorseBattery99!', secret, 10_000);

  assert.equal(envelope.v, 1);
  assert.ok(envelope.ciphertext.length > 10);
  assert.equal(envelope.ciphertext.includes('Passport'), false);

  const decoded = await decryptJSONWithPassphrase<typeof secret>('CorrectHorseBattery99!', envelope);
  assert.deepEqual(decoded, secret);

  await assert.rejects(() =>
    decryptJSONWithPassphrase('WrongPassphrase!', envelope)
  );
});

test('deriveAesKey + encryptBytesWithKey + encryptStringWithKey roundtrips binary and string secrets', async () => {
  const { key, salt } = await deriveAesKey('VaultKey#2026', undefined, 10_000);
  const bytes = new Uint8Array([10, 42, 99, 128, 255, 0, 7]);
  const encBytes = await encryptBytesWithKey(key, bytes);
  const decBytes = await decryptBytesWithKey(key, encBytes.iv, encBytes.ciphertextBytes);
  assert.deepEqual(Array.from(decBytes), Array.from(bytes));

  const encStr = await encryptStringWithKey(key, 'Private Diary Entry — Page 1');
  const { key: rederived } = await deriveAesKey('VaultKey#2026', salt, 10_000);
  const decStr = await decryptStringWithKey(rederived, encStr.iv, encStr.ciphertext);
  assert.equal(decStr, 'Private Diary Entry — Page 1');
});

test('createPassphraseVerifier validates matching passphrases and rejects wrong ones', async () => {
  const verifier = await createPassphraseVerifier('MySecretPass!42', 10_000);
  assert.equal(await verifyPassphrase('MySecretPass!42', verifier), true);
  assert.equal(await verifyPassphrase('mysecretpass!42', verifier), false);
});

test('sha256Hex produces deterministic 64-char hex digest and archive manifest detects tampering', async () => {
  const h1 = await sha256Hex('omnia-check');
  const h2 = await sha256Hex('omnia-check');
  assert.equal(h1.length, 64);
  assert.equal(h1, h2);

  const envelope = await buildVerifiedArchiveManifest({ diaryCount: 3, photos: 12 });
  const ok = await verifyArchiveManifestChecksum(JSON.stringify(envelope));
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.payload, { diaryCount: 3, photos: 12 });

  const tampered = { ...envelope, payloadJson: '{"diaryCount":999}' };
  const bad = await verifyArchiveManifestChecksum(JSON.stringify(tampered));
  assert.equal(bad.valid, false);
});
