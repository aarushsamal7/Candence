import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from './AuthContext';
import {
  DEFAULT_APPOINTMENTS,
  DEFAULT_BOOKS,
  DEFAULT_CELEBRATIONS,
  DEFAULT_CHECKLISTS,
  DEFAULT_CONTACTS,
  DEFAULT_DIARIES,
  DEFAULT_DIARY_ENTRIES,
  DEFAULT_LIFE_GOALS,
  DEFAULT_MEDIA_ITEMS,
  DEFAULT_MEDIA_PLAYLISTS,
  DEFAULT_MEMORY_ALBUMS,
  DEFAULT_MEMORY_ITEMS,
  DEFAULT_MINI_APPS,
  DEFAULT_OCCASIONS,
  DEFAULT_PALETTES,
  DEFAULT_PET_STATE,
  DEFAULT_REFLECTIONS,
  DEFAULT_ROUTINES,
  DEFAULT_SCRAPBOOKS,
  DEFAULT_SUBSCRIPTIONS,
  DEFAULT_TIMELINE_EVENTS,
  DEFAULT_TRIPS,
  DEFAULT_UNIVERSE_HUBS,
  DEFAULT_WARRANTIES,
  DEFAULT_WISHLIST_ITEMS,
} from '../data/omniaUniverseData';
import {
  DiaryEntry,
  OmniaUniverseState,
  UniverseHubFlags,
  UniverseNavSection,
  VaultItemMeta,
} from '../types/omniaUniverse';
import {
  createPassphraseVerifier,
  decryptBytesWithKey,
  decryptJSONWithPassphrase,
  deriveAesKey,
  encryptBytesWithKey,
  encryptJSONWithPassphrase,
  verifyPassphrase,
} from '../utils/omniaCrypto';
import {
  deleteEncryptedVaultRecord,
  getEncryptedVaultRecord,
  putEncryptedVaultRecord,
  putMediaBlob,
} from '../utils/universeVault';
import { formatFirestoreActionError } from '../utils/firebaseHelpers';

const UNIVERSE_STORAGE_KEY = 'omnia_universe_v1';

export const DEFAULT_UNIVERSE_STATE: OmniaUniverseState = {
  universeHubs: DEFAULT_UNIVERSE_HUBS,
  hiddenEntriesPrivateMode: false,

  diaries: DEFAULT_DIARIES,
  diaryEntries: DEFAULT_DIARY_ENTRIES,
  diaryReminderTime: '21:00',

  memoryAlbums: DEFAULT_MEMORY_ALBUMS,
  memoryItems: DEFAULT_MEMORY_ITEMS,

  scrapbooks: DEFAULT_SCRAPBOOKS,

  appointments: DEFAULT_APPOINTMENTS,
  occasions: DEFAULT_OCCASIONS,
  checklists: DEFAULT_CHECKLISTS,
  contacts: DEFAULT_CONTACTS,
  emergencyRecords: [
    {
      id: 'emg-1',
      label: 'Primary Emergency Contact',
      contactOrValue: 'Set phone & medical allergy summary locally',
      notes: 'Stored locally; place ultra-sensitive copies inside the Encrypted Vault.',
      isPrivate: true,
    },
  ],
  subscriptions: DEFAULT_SUBSCRIPTIONS,
  warranties: DEFAULT_WARRANTIES,

  wishlistItems: DEFAULT_WISHLIST_ITEMS,
  trips: DEFAULT_TRIPS,
  mediaItems: DEFAULT_MEDIA_ITEMS,
  mediaPlaylists: DEFAULT_MEDIA_PLAYLISTS,
  books: DEFAULT_BOOKS,
  lifeGoals: DEFAULT_LIFE_GOALS,
  timelineEvents: DEFAULT_TIMELINE_EVENTS,
  timelineTheme: 'glass',
  pet: DEFAULT_PET_STATE,
  palettes: DEFAULT_PALETTES,
  artworks: [],
  vault: {
    initialized: false,
    autoLockMinutes: 10,
    folders: [
      { id: 'vf-docs', name: 'Identity & Legal Docs', permissionNote: 'AES-GCM-256 Encrypted Locally' },
      { id: 'vf-photos', name: 'Private Photos', permissionNote: 'AES-GCM-256 Encrypted Locally' },
      { id: 'vf-notes', name: 'Confidential Notes & Recovery Codes', permissionNote: 'AES-GCM-256 Encrypted Locally' },
    ],
    items: [],
    accessLog: [],
  },
  savedDiscoveries: [],
  customCuriosities: [],
  celebrations: DEFAULT_CELEBRATIONS,
  routines: DEFAULT_ROUTINES,
  virtualRoom: {
    renderMode: '3d',
    timeOfDay: 'afternoon',
    deskLampOn: true,
    accentHex: '#2563eb',
    cameraPreset: 'overview',
    unlockedItems: ['Brass Telescope', 'Vinyl Turntable', 'Botanical Planter'],
  },
  reflections: DEFAULT_REFLECTIONS,
  futureLetters: [
    {
      id: 'fl-1',
      title: 'To Myself One Year From Today',
      kind: 'Future Self',
      writtenAt: '2026-12-01',
      unlockDate: '2027-12-01',
      body: 'Hope you are still curious, calm under pressure, and enjoying quiet mornings.',
      isPrivate: true,
    },
  ],
  personalPrinciples: [
    'Deep single-task focus beats scattered busyness.',
    'Document mistakes gently and turn them into checklists.',
    'Protect sleep, walks, and creative play.',
  ],
  lifeLessons: [
    'Small daily habits compound quietly over six months.',
  ],
  miniApps: DEFAULT_MINI_APPS,
  archiveCustomFolders: ['Certificates', 'Travel Tickets', 'Family Scans'],
};

function loadUniverseState(): OmniaUniverseState {
  try {
    const raw = localStorage.getItem(UNIVERSE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OmniaUniverseState>;
      return {
        ...DEFAULT_UNIVERSE_STATE,
        ...parsed,
        universeHubs: { ...DEFAULT_UNIVERSE_HUBS, ...(parsed.universeHubs ?? {}) },
        pet: { ...DEFAULT_PET_STATE, ...(parsed.pet ?? {}) },
        vault: { ...DEFAULT_UNIVERSE_STATE.vault, ...(parsed.vault ?? {}) },
        virtualRoom: { ...DEFAULT_UNIVERSE_STATE.virtualRoom, ...(parsed.virtualRoom ?? {}) },
      };
    }
  } catch {
    // ignore storage read failure
  }
  return DEFAULT_UNIVERSE_STATE;
}

interface OmniaUniverseContextValue {
  universe: OmniaUniverseState;
  setUniverse: (updater: (prev: OmniaUniverseState) => OmniaUniverseState) => void;
  toggleUniverseHub: (hub: UniverseNavSection) => void;
  saveBlobToVaultStorage: (id: string, file: File | Blob) => Promise<void>;

  // Real In-Memory AES-GCM Vault State
  vaultUnlocked: boolean;
  setupVaultPassphrase: (passphrase: string) => Promise<void>;
  unlockVaultPassphrase: (passphrase: string) => Promise<boolean>;
  lockVault: (reason?: string) => void;
  addEncryptedVaultItem: (input: {
    folderId: string;
    title: string;
    kind: VaultItemMeta['kind'];
    mimeType: string;
    bytes: Uint8Array;
    sensitiveWarning: boolean;
  }) => Promise<VaultItemMeta | null>;
  decryptVaultItemBytes: (item: VaultItemMeta) => Promise<Uint8Array | null>;
  deleteVaultItem: (itemId: string) => Promise<void>;
  getVaultPassphraseForExport: () => string | null;

  // Optional End-to-End Encrypted Diary Sync with Firestore
  syncingDiaryCloud: boolean;
  diaryCloudStatus: string | null;
  syncDiaryEntryEncryptedToCloud: (entry: DiaryEntry, passphrase: string) => Promise<void>;
  pullEncryptedDiaryFromCloud: (passphrase: string) => Promise<number>;
}

const OmniaUniverseContext = createContext<OmniaUniverseContextValue | null>(null);

export const OmniaUniverseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const initial = useMemo(() => loadUniverseState(), []);
  const [universe, setUniverse] = useState<OmniaUniverseState>(initial);

  // Security critical: passphrases & CryptoKey reside strictly in React ref memory, never persisted.
  const vaultPassRef = useRef<string | null>(null);
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const lastActivityRef = useRef<number>(Date.now());

  const [syncingDiaryCloud, setSyncingDiaryCloud] = useState(false);
  const [diaryCloudStatus, setDiaryCloudStatus] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(UNIVERSE_STORAGE_KEY, JSON.stringify(universe));
    } catch {
      // ignore storage quota warning
    }
  }, [universe]);

  const appendVaultLog = useCallback((action: string, detail: string) => {
    setUniverse((prev) => ({
      ...prev,
      vault: {
        ...prev.vault,
        accessLog: [
          {
            id: `vlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            action,
            detail,
            timestamp: new Date().toISOString(),
          },
          ...prev.vault.accessLog,
        ].slice(0, 60),
      },
    }));
  }, []);

  const lockVault = useCallback(
    (reason = 'Locked manually') => {
      vaultPassRef.current = null;
      setVaultUnlocked(false);
      appendVaultLog('Vault Locked', reason);
    },
    [appendVaultLog]
  );

  // Track activity and enforce configurable inactivity auto-lock for Private Vault
  useEffect(() => {
    if (!vaultUnlocked) return;
    const mark = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', mark, { passive: true });
    window.addEventListener('keydown', mark, { passive: true });

    const interval = window.setInterval(() => {
      const limitMs = Math.max(1, universe.vault.autoLockMinutes || 10) * 60_000;
      if (Date.now() - lastActivityRef.current >= limitMs) {
        lockVault(`Auto-locked after ${universe.vault.autoLockMinutes}m inactivity`);
      }
    }, 15_000);

    return () => {
      window.removeEventListener('pointerdown', mark);
      window.removeEventListener('keydown', mark);
      window.clearInterval(interval);
    };
  }, [vaultUnlocked, universe.vault.autoLockMinutes, lockVault]);

  const toggleUniverseHub = useCallback((hub: keyof UniverseHubFlags) => {
    setUniverse((prev) => ({
      ...prev,
      universeHubs: { ...prev.universeHubs, [hub]: !prev.universeHubs[hub] },
    }));
  }, []);

  const saveBlobToVaultStorage = useCallback(async (id: string, file: File | Blob) => {
    await putMediaBlob(id, file);
  }, []);

  const setupVaultPassphrase = useCallback(
    async (passphrase: string) => {
      const verifier = await createPassphraseVerifier(passphrase);
      vaultPassRef.current = passphrase;
      lastActivityRef.current = Date.now();
      setVaultUnlocked(true);
      setUniverse((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          initialized: true,
          passphraseVerifier: verifier,
          accessLog: [
            {
              id: `vlog-${Date.now()}`,
              action: 'Vault Passphrase Initialized',
              detail: 'PBKDF2-SHA256 (150k iterations) + AES-GCM-256 configured locally',
              timestamp: new Date().toISOString(),
            },
            ...prev.vault.accessLog,
          ].slice(0, 60),
        },
      }));
    },
    []
  );

  const unlockVaultPassphrase = useCallback(
    async (passphrase: string): Promise<boolean> => {
      const verifier = universe.vault.passphraseVerifier;
      if (!verifier) return false;
      const ok = await verifyPassphrase(passphrase, verifier);
      if (ok) {
        vaultPassRef.current = passphrase;
        lastActivityRef.current = Date.now();
        setVaultUnlocked(true);
        appendVaultLog('Vault Unlocked', 'Authenticated via PBKDF2 + AES-GCM passphrase check');
      } else {
        appendVaultLog('Failed Unlock Attempt', 'Invalid passphrase rejected cleanly');
      }
      return ok;
    },
    [universe.vault.passphraseVerifier, appendVaultLog]
  );

  const addEncryptedVaultItem = useCallback(
    async (input: {
      folderId: string;
      title: string;
      kind: VaultItemMeta['kind'];
      mimeType: string;
      bytes: Uint8Array;
      sensitiveWarning: boolean;
    }): Promise<VaultItemMeta | null> => {
      const pass = vaultPassRef.current;
      if (!pass) return null;

      const { key, salt } = await deriveAesKey(pass);
      const { iv, ciphertextBytes } = await encryptBytesWithKey(key, input.bytes);
      const { bytesToBase64 } = await import('../utils/omniaCrypto');
      const cipherB64 = bytesToBase64(ciphertextBytes);

      const id = `vitem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await putEncryptedVaultRecord(id, cipherB64);

      const meta: VaultItemMeta = {
        id,
        folderId: input.folderId,
        title: input.title,
        kind: input.kind,
        mimeType: input.mimeType,
        sizeBytes: input.bytes.byteLength,
        sensitiveWarning: input.sensitiveWarning,
        createdAt: new Date().toISOString(),
        salt,
        iv,
      };

      setUniverse((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          items: [meta, ...prev.vault.items],
          accessLog: [
            {
              id: `vlog-${Date.now()}`,
              action: 'Encrypted Item Stored',
              detail: `${meta.title} (${Math.max(1, Math.round(meta.sizeBytes / 1024))} KB AES-GCM-256)`,
              timestamp: new Date().toISOString(),
            },
            ...prev.vault.accessLog,
          ].slice(0, 60),
        },
      }));
      return meta;
    },
    []
  );

  const decryptVaultItemBytes = useCallback(
    async (item: VaultItemMeta): Promise<Uint8Array | null> => {
      const pass = vaultPassRef.current;
      if (!pass) return null;
      const cipherB64 = await getEncryptedVaultRecord(item.id);
      if (!cipherB64) return null;

      const { base64ToBytes } = await import('../utils/omniaCrypto');
      const { key } = await deriveAesKey(pass, item.salt);
      const plainBytes = await decryptBytesWithKey(key, item.iv, base64ToBytes(cipherB64));
      appendVaultLog('Decrypted Vault Item', item.title);
      return plainBytes;
    },
    [appendVaultLog]
  );

  const deleteVaultItem = useCallback(
    async (itemId: string) => {
      await deleteEncryptedVaultRecord(itemId);
      setUniverse((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          items: prev.vault.items.filter((i) => i.id !== itemId),
        },
      }));
      appendVaultLog('Vault Item Removed', itemId);
    },
    [appendVaultLog]
  );

  const syncDiaryEntryEncryptedToCloud = useCallback(
    async (entry: DiaryEntry, passphrase: string) => {
      if (!user || !user.emailVerified) {
        setDiaryCloudStatus('Sign in with Google on Community & Groups to enable encrypted cloud backup.');
        return;
      }
      if (!passphrase.trim()) {
        setDiaryCloudStatus('Enter a diary encryption passphrase before syncing to cloud.');
        return;
      }
      setSyncingDiaryCloud(true);
      setDiaryCloudStatus(null);
      const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
      const docPath = `users/${user.uid}/encryptedDiary/${safeId}`;
      try {
        const envelope = await encryptJSONWithPassphrase(passphrase, {
          id: entry.id,
          diaryId: entry.diaryId,
          date: entry.date,
          title: entry.title,
          body: entry.body,
          mood: entry.mood,
          category: entry.category,
          tags: entry.tags,
          location: entry.location,
          weather: entry.weather,
          updatedAt: entry.updatedAt,
        });

        await setDoc(doc(db, 'users', user.uid, 'encryptedDiary', safeId), {
          entryId: safeId,
          ownerId: user.uid,
          salt: envelope.salt,
          iv: envelope.iv,
          ciphertext: envelope.ciphertext.slice(0, 118000),
          iterations: envelope.iterations,
          updatedAt: serverTimestamp(),
        });

        setUniverse((prev) => ({
          ...prev,
          diaryEntries: prev.diaryEntries.map((e) =>
            e.id === entry.id ? { ...e, encryptedPayload: envelope, cloudSyncedAt: new Date().toISOString() } : e
          ),
        }));
        setDiaryCloudStatus(`Encrypted "${entry.title}" client-side (AES-GCM-256) and synced to Firestore.`);
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, docPath);
        } catch (wrapped) {
          setDiaryCloudStatus(formatFirestoreActionError(wrapped, 'Unable to sync encrypted diary entry.'));
        }
      } finally {
        setSyncingDiaryCloud(false);
      }
    },
    [user]
  );

  const pullEncryptedDiaryFromCloud = useCallback(
    async (passphrase: string): Promise<number> => {
      if (!user || !user.emailVerified) {
        setDiaryCloudStatus('Sign in with Google first to restore encrypted diary backups.');
        return 0;
      }
      if (!passphrase.trim()) {
        setDiaryCloudStatus('Enter your diary encryption passphrase to decrypt cloud backups.');
        return 0;
      }
      setSyncingDiaryCloud(true);
      setDiaryCloudStatus(null);
      const colPath = `users/${user.uid}/encryptedDiary`;
      try {
        const snap = await getDocs(collection(db, 'users', user.uid, 'encryptedDiary'));
        let restored = 0;
        const incomingEntries: DiaryEntry[] = [];
        for (const d of snap.docs) {
          const data = d.data() as {
            entryId: string;
            salt: string;
            iv: string;
            ciphertext: string;
            iterations: number;
          };
          try {
            const plain = await decryptJSONWithPassphrase<Partial<DiaryEntry>>(passphrase, {
              v: 1,
              salt: data.salt,
              iv: data.iv,
              ciphertext: data.ciphertext,
              iterations: data.iterations,
            });
            if (plain && plain.id) {
              incomingEntries.push({
                id: plain.id,
                diaryId: plain.diaryId || 'db-daily',
                date: plain.date || new Date().toISOString().slice(0, 10),
                createdAt: plain.updatedAt || new Date().toISOString(),
                updatedAt: plain.updatedAt || new Date().toISOString(),
                title: plain.title || 'Restored Entry',
                body: plain.body || '',
                mood: plain.mood || 'Reflective',
                category: plain.category || 'Daily Life',
                tags: plain.tags || [],
                location: plain.location || '',
                weather: plain.weather || '',
                favorite: false,
                bookmarked: false,
                archived: false,
                locked: false,
                hiddenFolder: '',
                attachments: [],
                history: [],
                cloudSyncedAt: new Date().toISOString(),
              });
              restored++;
            }
          } catch {
            // Skip entries encrypted with a different passphrase
          }
        }
        if (incomingEntries.length > 0) {
          setUniverse((prev) => {
            const existingIds = new Set(prev.diaryEntries.map((e) => e.id));
            const merged = [...prev.diaryEntries];
            for (const entry of incomingEntries) {
              if (!existingIds.has(entry.id)) {
                merged.unshift(entry);
              }
            }
            return { ...prev, diaryEntries: merged };
          });
        }
        setDiaryCloudStatus(
          restored > 0
            ? `Decrypted & restored ${restored} diary entries from encrypted Firestore backup.`
            : 'Checked cloud backup — 0 new entries decrypted with this passphrase.'
        );
        return restored;
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.LIST, colPath);
        } catch (wrapped) {
          setDiaryCloudStatus(formatFirestoreActionError(wrapped, 'Unable to read cloud diary backups.'));
        }
        return 0;
      } finally {
        setSyncingDiaryCloud(false);
      }
    },
    [user]
  );

  return (
    <OmniaUniverseContext.Provider
      value={{
        universe,
        setUniverse,
        toggleUniverseHub,
        saveBlobToVaultStorage,
        vaultUnlocked,
        setupVaultPassphrase,
        unlockVaultPassphrase,
        lockVault,
        addEncryptedVaultItem,
        decryptVaultItemBytes,
        deleteVaultItem,
        getVaultPassphraseForExport: () => vaultPassRef.current,
        syncingDiaryCloud,
        diaryCloudStatus,
        syncDiaryEntryEncryptedToCloud,
        pullEncryptedDiaryFromCloud,
      }}
    >
      {children}
    </OmniaUniverseContext.Provider>
  );
};

export function useUniverse(): OmniaUniverseContextValue {
  const ctx = useContext(OmniaUniverseContext);
  if (!ctx) throw new Error('useUniverse must be used inside OmniaUniverseProvider');
  return ctx;
}
