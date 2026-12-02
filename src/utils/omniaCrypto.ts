// Genuine client-side Web Crypto utilities using PBKDF2-SHA256 + AES-GCM-256.
// Note: Works in both modern browsers (window.crypto.subtle) and Node 20+ (globalThis.crypto.subtle).

export interface EncryptedEnvelope {
  v: 1;
  salt: string;
  iv: string;
  ciphertext: string;
  iterations: number;
}

const VERIFIER_SENTINEL = 'OMNIA_VERIFIED_VAULT_V1';
const DEFAULT_ITERATIONS = 150_000;

function getSubtle(): SubtleCrypto {
  const c = globalThis.crypto;
  if (!c || !c.subtle) {
    throw new Error('Web Crypto API (crypto.subtle) is unavailable in this environment.');
  }
  return c.subtle;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  globalThis.crypto.getRandomValues(buf);
  return buf;
}

export async function sha256Hex(input: string | ArrayBuffer | Uint8Array): Promise<string> {
  const subtle = getSubtle();
  const data =
    typeof input === 'string'
      ? new TextEncoder().encode(input)
      : input instanceof Uint8Array
        ? input
        : new Uint8Array(input);
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const digest = await subtle.digest('SHA-256', copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function deriveAesKey(
  passphrase: string,
  saltBase64?: string,
  iterations = DEFAULT_ITERATIONS
): Promise<{ key: CryptoKey; salt: string; iterations: number }> {
  const subtle = getSubtle();
  const saltBytes = saltBase64 ? base64ToBytes(saltBase64) : randomBytes(16);
  const saltCopy = new Uint8Array(saltBytes.byteLength);
  saltCopy.set(saltBytes);

  const keyMaterial = await subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  const key = await subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltCopy,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  return {
    key,
    salt: bytesToBase64(saltCopy),
    iterations,
  };
}

export async function encryptBytesWithKey(
  key: CryptoKey,
  plainBytes: Uint8Array
): Promise<{ iv: string; ciphertextBytes: Uint8Array }> {
  const subtle = getSubtle();
  const iv = randomBytes(12);
  const ivCopy = new Uint8Array(iv.byteLength);
  ivCopy.set(iv);
  const plainCopy = new Uint8Array(plainBytes.byteLength);
  plainCopy.set(plainBytes);

  const encrypted = await subtle.encrypt({ name: 'AES-GCM', iv: ivCopy }, key, plainCopy.buffer);
  return {
    iv: bytesToBase64(ivCopy),
    ciphertextBytes: new Uint8Array(encrypted),
  };
}

export async function decryptBytesWithKey(
  key: CryptoKey,
  ivBase64: string,
  ciphertextBytes: Uint8Array
): Promise<Uint8Array> {
  const subtle = getSubtle();
  const iv = base64ToBytes(ivBase64);
  const ivCopy = new Uint8Array(iv.byteLength);
  ivCopy.set(iv);
  const cipherCopy = new Uint8Array(ciphertextBytes.byteLength);
  cipherCopy.set(ciphertextBytes);

  const plain = await subtle.decrypt({ name: 'AES-GCM', iv: ivCopy }, key, cipherCopy.buffer);
  return new Uint8Array(plain);
}

export async function encryptStringWithKey(
  key: CryptoKey,
  plaintext: string
): Promise<{ iv: string; ciphertext: string }> {
  const { iv, ciphertextBytes } = await encryptBytesWithKey(key, new TextEncoder().encode(plaintext));
  return { iv, ciphertext: bytesToBase64(ciphertextBytes) };
}

export async function decryptStringWithKey(
  key: CryptoKey,
  ivBase64: string,
  ciphertextBase64: string
): Promise<string> {
  const plainBytes = await decryptBytesWithKey(key, ivBase64, base64ToBytes(ciphertextBase64));
  return new TextDecoder().decode(plainBytes);
}

export async function encryptJSONWithPassphrase(
  passphrase: string,
  payload: unknown,
  iterations = DEFAULT_ITERATIONS
): Promise<EncryptedEnvelope> {
  const { key, salt } = await deriveAesKey(passphrase, undefined, iterations);
  const { iv, ciphertext } = await encryptStringWithKey(key, JSON.stringify(payload));
  return { v: 1, salt, iv, ciphertext, iterations };
}

export async function decryptJSONWithPassphrase<T>(
  passphrase: string,
  envelope: EncryptedEnvelope
): Promise<T> {
  const { key } = await deriveAesKey(passphrase, envelope.salt, envelope.iterations || DEFAULT_ITERATIONS);
  const raw = await decryptStringWithKey(key, envelope.iv, envelope.ciphertext);
  return JSON.parse(raw) as T;
}

export async function createPassphraseVerifier(
  passphrase: string,
  iterations = DEFAULT_ITERATIONS
): Promise<EncryptedEnvelope> {
  return encryptJSONWithPassphrase(passphrase, { sentinel: VERIFIER_SENTINEL }, iterations);
}

export async function verifyPassphrase(
  passphrase: string,
  verifier: EncryptedEnvelope
): Promise<boolean> {
  try {
    const res = await decryptJSONWithPassphrase<{ sentinel?: string }>(passphrase, verifier);
    return res?.sentinel === VERIFIER_SENTINEL;
  } catch {
    return false;
  }
}

export async function isWebAuthnSupported(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof PublicKeyCredential === 'undefined') return false;
  try {
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
}
