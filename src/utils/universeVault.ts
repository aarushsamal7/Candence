// Browser IndexedDB storage for binary media blobs (photos, videos, audio, PDFs)
// and encrypted Private Vault payloads (stored exclusively as AES-GCM ciphertext bytes).

const DB_NAME = 'omnia_private_vault_v1';
const DB_VERSION = 1;
const STORE_MEDIA = 'media_blobs';
const STORE_VAULT = 'encrypted_vault_blobs';

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA);
      }
      if (!db.objectStoreNames.contains(STORE_VAULT)) {
        db.createObjectStore(STORE_VAULT);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putMediaBlob(id: string, blob: Blob): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getMediaBlob(id: string): Promise<Blob | null> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readonly');
    const req = tx.objectStore(STORE_MEDIA).get(id);
    req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface StoredEncryptedVaultRecord {
  id: string;
  ciphertextBase64: string;
}

export async function putEncryptedVaultRecord(id: string, ciphertextBase64: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VAULT, 'readwrite');
    tx.objectStore(STORE_VAULT).put({ id, ciphertextBase64 }, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getEncryptedVaultRecord(id: string): Promise<string | null> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VAULT, 'readonly');
    const req = tx.objectStore(STORE_VAULT).get(id);
    req.onsuccess = () => {
      const rec = req.result as StoredEncryptedVaultRecord | undefined;
      resolve(rec?.ciphertextBase64 ?? null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteEncryptedVaultRecord(id: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VAULT, 'readwrite');
    tx.objectStore(STORE_VAULT).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllEncryptedVaultRecords(): Promise<StoredEncryptedVaultRecord[]> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VAULT, 'readonly');
    const req = tx.objectStore(STORE_VAULT).getAll();
    req.onsuccess = () => resolve((req.result as StoredEncryptedVaultRecord[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function estimateBrowserStorageUsage(): Promise<{
  usageBytes: number | null;
  quotaBytes: number | null;
  localStorageBytes: number;
}> {
  let localStorageBytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) localStorageBytes += (localStorage.getItem(k) || '').length * 2;
    }
  } catch {
    localStorageBytes = 0;
  }

  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      usageBytes = typeof est.usage === 'number' ? est.usage : null;
      quotaBytes = typeof est.quota === 'number' ? est.quota : null;
    }
  } catch {
    // ignore estimate failure
  }

  return { usageBytes, quotaBytes, localStorageBytes };
}
