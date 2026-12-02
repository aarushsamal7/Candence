import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BookLock,
  BookOpen,
  Bookmark,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderLock,
  History,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MapPin,
  PenTool,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useUniverse } from '../../../context/OmniaUniverseContext';
import { DIARY_WRITING_PROMPTS } from '../../../data/omniaUniverseData';
import { DiaryBook, DiaryEntry, DiaryThemeStyle, VaultItemMeta } from '../../../types/omniaUniverse';
import { decryptJSONWithPassphrase, encryptJSONWithPassphrase, isWebAuthnSupported } from '../../../utils/omniaCrypto';
import { getAllEncryptedVaultRecords, getMediaBlob, putEncryptedVaultRecord } from '../../../utils/universeVault';

export const DigitalDiaryView: React.FC = () => {
  const { user } = useAuth();
  const {
    universe,
    setUniverse,
    saveBlobToVaultStorage,
    syncingDiaryCloud,
    diaryCloudStatus,
    syncDiaryEntryEncryptedToCloud,
    pullEncryptedDiaryFromCloud,
  } = useUniverse();

  const [activeDiaryId, setActiveDiaryId] = useState<string>(universe.diaries[0]?.id || 'db-daily');
  const [selectedEntryId, setSelectedEntryId] = useState<string>(universe.diaryEntries[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [privateMode, setPrivateMode] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [unlockedEntryIds, setUnlockedEntryIds] = useState<Record<string, boolean>>({});
  const [cloudPassphrase, setCloudPassphrase] = useState('');
  const [showNewDiary, setShowNewDiary] = useState(false);
  const [newDiaryName, setNewDiaryName] = useState('');
  const [newDiaryTheme, setNewDiaryTheme] = useState<DiaryThemeStyle>('paper');
  const [showDrawPad, setShowDrawPad] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [pageTurnAnim, setPageTurnAnim] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingActiveRef = useRef(false);

  const activeDiary: DiaryBook =
    universe.diaries.find((d) => d.id === activeDiaryId) || universe.diaries[0];

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return universe.diaryEntries
      .filter((e) => e.diaryId === activeDiary?.id)
      .filter((e) => (showArchived ? e.archived : !e.archived))
      .filter((e) => (showHidden ? true : !e.hiddenFolder))
      .filter((e) => !filterDate || e.date === filterDate)
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          e.body.toLowerCase().includes(q) ||
          e.mood.toLowerCase().includes(q) ||
          e.tags.some((t) => t.toLowerCase().includes(q))
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [universe.diaryEntries, activeDiary?.id, showArchived, showHidden, filterDate, searchQuery]);

  const activeEntry =
    universe.diaryEntries.find((e) => e.id === selectedEntryId) || filteredEntries[0] || null;

  // Resolve blob preview URLs for selected entry attachments
  useEffect(() => {
    if (!activeEntry) return;
    let cancelled = false;
    (async () => {
      for (const att of activeEntry.attachments) {
        if (att.vaultBlobId && !previewUrls[att.id]) {
          const blob = await getMediaBlob(att.vaultBlobId);
          if (blob && !cancelled) {
            const url = URL.createObjectURL(blob);
            setPreviewUrls((prev) => ({ ...prev, [att.id]: url }));
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeEntry, previewUrls]);

  const selectEntry = (id: string) => {
    setPageTurnAnim(true);
    setSelectedEntryId(id);
    window.setTimeout(() => setPageTurnAnim(false), 280);
  };

  const createNewEntry = () => {
    const now = new Date();
    const entry: DiaryEntry = {
      id: `de-${Date.now()}`,
      diaryId: activeDiary.id,
      date: now.toISOString().slice(0, 10),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      title: 'Untitled Entry',
      body: '',
      mood: 'Reflective',
      category: 'Daily Life',
      tags: [],
      location: '',
      weather: '',
      favorite: false,
      bookmarked: false,
      archived: false,
      locked: false,
      hiddenFolder: '',
      attachments: [],
      history: [],
    };
    setUniverse((prev) => ({ ...prev, diaryEntries: [entry, ...prev.diaryEntries] }));
    selectEntry(entry.id);
  };

  const updateActiveEntry = (patch: Partial<DiaryEntry>, recordHistory = false) => {
    if (!activeEntry) return;
    const nowIso = new Date().toISOString();
    setUniverse((prev) => ({
      ...prev,
      diaryEntries: prev.diaryEntries.map((e) => {
        if (e.id !== activeEntry.id) return e;
        const history = recordHistory
          ? [
              { id: `dh-${Date.now()}`, savedAt: nowIso, title: e.title, body: e.body },
              ...e.history,
            ].slice(0, 15)
          : e.history;
        return { ...e, ...patch, updatedAt: nowIso, history };
      }),
    }));
  };

  const handleAttachmentUpload = async (files: FileList | null) => {
    if (!files || !activeEntry) return;
    const added = [];
    for (const file of Array.from(files)) {
      const blobId = `diary-att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveBlobToVaultStorage(blobId, file);
      const kind: 'image' | 'video' | 'audio' | 'document' = file.type.startsWith('image/')
        ? 'image'
        : file.type.startsWith('video/')
          ? 'video'
          : file.type.startsWith('audio/')
            ? 'audio'
            : 'document';
      added.push({
        id: blobId,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        kind,
        vaultBlobId: blobId,
      });
    }
    updateActiveEntry({ attachments: [...activeEntry.attachments, ...added] });
    setStatusMsg(`Attached ${added.length} file(s) safely in local IndexedDB storage.`);
  };

  const handleLockEntry = async () => {
    if (!activeEntry || !pinInput.trim()) {
      setStatusMsg('Enter a PIN or passphrase to encrypt this entry.');
      return;
    }
    const encrypted = await encryptJSONWithPassphrase(pinInput.trim(), {
      title: activeEntry.title,
      body: activeEntry.body,
    });
    updateActiveEntry({
      locked: true,
      title: 'Locked Diary Entry',
      body: '',
      encryptedPayload: encrypted,
    });
    setPinInput('');
    setUnlockedEntryIds((prev) => ({ ...prev, [activeEntry.id]: false }));
    setStatusMsg('Entry encrypted with AES-GCM-256 and locked.');
  };

  const handleUnlockEntry = async () => {
    if (!activeEntry || !activeEntry.encryptedPayload || !pinInput.trim()) return;
    try {
      const dec = await decryptJSONWithPassphrase<{ title: string; body: string }>(
        pinInput.trim(),
        activeEntry.encryptedPayload
      );
      updateActiveEntry({ title: dec.title, body: dec.body });
      setUnlockedEntryIds((prev) => ({ ...prev, [activeEntry.id]: true }));
      setPinInput('');
      setStatusMsg('Entry decrypted for reading in this session.');
    } catch {
      setStatusMsg('Incorrect passphrase for this locked entry.');
    }
  };

  const exportDiaryBackup = () => {
    const data = JSON.stringify(
      { diaries: universe.diaries, entries: universe.diaryEntries, exportedAt: new Date().toISOString() },
      null,
      2
    );
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnia-diary-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const paperThemeClass =
    activeDiary?.theme === 'leather'
      ? 'bg-stone-900 text-amber-50 border-amber-700/40'
      : activeDiary?.theme === 'paper'
        ? 'bg-amber-50/95 text-stone-900 border-amber-200 dark:bg-stone-900/95 dark:text-amber-50'
        : activeDiary?.theme === 'minimalist'
          ? 'bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100'
          : 'glass-panel';

  const bgPatternClass =
    activeDiary?.bgPattern === 'ruled'
      ? 'diary-pattern-ruled'
      : activeDiary?.bgPattern === 'grid'
        ? 'diary-pattern-grid'
        : activeDiary?.bgPattern === 'dots'
          ? 'diary-pattern-dots'
          : '';

  const entryLockedHidden = Boolean(activeEntry?.locked && !unlockedEntryIds[activeEntry.id]);

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[var(--cadence-accent)]" />
            <span>Digital Diary &amp; Private Journal</span>
          </h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Multiple custom diaries, paper/leather/glass editions, media attachments, per-entry AES-GCM lock &amp; optional encrypted cloud sync.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setPrivateMode((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 ${
              privateMode ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent' : 'border-[var(--cadence-border)]'
            }`}
          >
            {privateMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{privateMode ? 'Private Blur On' : 'Private Mode'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
          <button
            type="button"
            onClick={exportDiaryBackup}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Backup JSON</span>
          </button>
          <button
            type="button"
            onClick={createNewEntry}
            className="px-3.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Entry</span>
          </button>
        </div>
      </div>

      {(statusMsg || diaryCloudStatus) && (
        <div className="px-4 py-2 rounded-xl bg-[var(--cadence-accent-soft)] text-xs font-medium flex items-center justify-between">
          <span>{diaryCloudStatus || statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Multiple Diaries Bar */}
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {universe.diaries.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setActiveDiaryId(d.id)}
              className={`px-3 py-2 rounded-xl border flex items-center gap-2 transition-all ${
                d.id === activeDiary?.id
                  ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)] font-semibold'
                  : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
              }`}
            >
              <span className="w-3 h-3 rounded-sm" style={{ background: d.coverColor }} />
              <span>{d.name}</span>
              {d.isPrivate && <Lock className="w-3 h-3 opacity-70" />}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowNewDiary((v) => !v)}
            className="px-2.5 py-2 rounded-xl border border-dashed border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
          >
            + Add Diary Book
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[var(--cadence-text-muted)]">Daily Reminder:</label>
          <input
            type="time"
            value={universe.diaryReminderTime}
            onChange={(e) => setUniverse((p) => ({ ...p, diaryReminderTime: e.target.value }))}
            className="px-2 py-1 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
          />
          <select
            value={activeDiary?.theme || 'paper'}
            onChange={(e) =>
              setUniverse((p) => ({
                ...p,
                diaries: p.diaries.map((d) =>
                  d.id === activeDiary.id ? { ...d, theme: e.target.value as DiaryThemeStyle } : d
                ),
              }))
            }
            aria-label="Diary theme style"
            className="px-2 py-1 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          >
            <option value="paper">Warm Paper</option>
            <option value="leather">Classic Leather</option>
            <option value="minimalist">Minimalist Sheet</option>
            <option value="glass">Liquid Glass</option>
          </select>
          <select
            value={activeDiary?.bgPattern || 'ruled'}
            onChange={(e) =>
              setUniverse((p) => ({
                ...p,
                diaries: p.diaries.map((d) =>
                  d.id === activeDiary.id ? { ...d, bgPattern: e.target.value as DiaryBook['bgPattern'] } : d
                ),
              }))
            }
            aria-label="Diary writing grid"
            className="px-2 py-1 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          >
            <option value="ruled">Ruled Lines</option>
            <option value="grid">Engineering Grid</option>
            <option value="dots">Dot Journal</option>
            <option value="blank">Clean Blank</option>
          </select>
        </div>
      </div>

      {showNewDiary && (
        <div className="glass-panel p-4 flex flex-wrap items-center gap-2 text-xs">
          <input
            value={newDiaryName}
            onChange={(e) => setNewDiaryName(e.target.value)}
            placeholder="New diary title (e.g. Gratitude, Travel Notes)..."
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <select
            value={newDiaryTheme}
            onChange={(e) => setNewDiaryTheme(e.target.value as DiaryThemeStyle)}
            className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          >
            <option value="paper">Paper</option>
            <option value="leather">Leather</option>
            <option value="minimalist">Minimalist</option>
            <option value="glass">Glass</option>
          </select>
          <button
            type="button"
            onClick={() => {
              if (!newDiaryName.trim()) return;
              const nb: DiaryBook = {
                id: `db-${Date.now()}`,
                name: newDiaryName.trim(),
                purpose: 'Custom personal journal',
                theme: newDiaryTheme,
                coverColor: '#0284c7',
                accentColor: '#38bdf8',
                fontStyle: 'serif',
                bgPattern: 'ruled',
                isPrivate: false,
              };
              setUniverse((p) => ({ ...p, diaries: [...p.diaries, nb] }));
              setActiveDiaryId(nb.id);
              setNewDiaryName('');
              setShowNewDiary(false);
            }}
            className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
          >
            Create Diary
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Navigation & Timeline Column */}
        <div className="lg:col-span-4 glass-panel p-4 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--cadence-text-muted)]" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search keyword, mood, tag..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
            </div>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              aria-label="Filter diary by calendar date"
              className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="accent-[var(--cadence-accent)]" />
              <span>Archived</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} className="accent-[var(--cadence-accent)]" />
              <span>Include Hidden Folders</span>
            </label>
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredEntries.map((entry) => {
              const selected = activeEntry?.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => selectEntry(entry.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    selected
                      ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                      : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)] hover:border-[var(--cadence-accent)]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[11px] text-[var(--cadence-text-muted)]">{entry.date}</span>
                    <div className="flex items-center gap-1">
                      {entry.favorite && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
                      {entry.bookmarked && <Bookmark className="w-3 h-3 text-sky-500" />}
                      {entry.locked && <Lock className="w-3 h-3 text-rose-500" />}
                    </div>
                  </div>
                  <div className={`font-semibold text-sm mt-0.5 truncate ${privateMode ? 'blur-xs' : ''}`}>
                    {entry.title || 'Untitled Entry'}
                  </div>
                  <div className={`text-[11px] text-[var(--cadence-text-muted)] truncate mt-0.5 ${privateMode ? 'blur-xs' : ''}`}>
                    {entry.locked ? 'Encrypted with AES-GCM-256' : entry.body || 'Empty page...'}
                  </div>
                </button>
              );
            })}
            {filteredEntries.length === 0 && (
              <div className="py-8 text-center text-[var(--cadence-text-muted)]">No matching diary entries.</div>
            )}
          </div>

          {/* Optional Encrypted Cloud Sync Panel */}
          <div className="pt-3 border-t border-[var(--cadence-border)] space-y-2">
            <div className="font-semibold flex items-center gap-1.5">
              <CloudUpload className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
              <span>Optional Encrypted Cloud Sync</span>
            </div>
            <p className="text-[11px] text-[var(--cadence-text-muted)]">
              {user
                ? `Encrypts locally with AES-GCM-256 before writing ciphertext to Firestore (${user.email}).`
                : 'Sign in on Community & Groups to enable encrypted Firestore diary backups.'}
            </p>
            <input
              type="password"
              value={cloudPassphrase}
              onChange={(e) => setCloudPassphrase(e.target.value)}
              placeholder="Cloud backup encryption passphrase..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={!activeEntry || syncingDiaryCloud}
                onClick={() => activeEntry && void syncDiaryEntryEncryptedToCloud(activeEntry, cloudPassphrase)}
                className="flex-1 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium disabled:opacity-40"
              >
                {syncingDiaryCloud ? 'Syncing...' : 'Encrypt & Sync Entry'}
              </button>
              <button
                type="button"
                disabled={syncingDiaryCloud}
                onClick={() => void pullEncryptedDiaryFromCloud(cloudPassphrase)}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
              >
                Restore
              </button>
            </div>
          </div>
        </div>

        {/* Right Diary Writing Page */}
        <div
          className={`lg:col-span-8 rounded-2xl border p-6 shadow-xl transition-all duration-300 space-y-4 ${paperThemeClass} ${bgPatternClass} ${
            pageTurnAnim ? 'scale-[0.985] opacity-80' : 'scale-100 opacity-100'
          }`}
          style={{
            fontFamily:
              activeDiary?.fontStyle === 'serif'
                ? 'Georgia, serif'
                : activeDiary?.fontStyle === 'mono'
                  ? 'monospace'
                  : 'inherit',
          }}
        >
          {activeEntry ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-current/15 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={activeEntry.date}
                    onChange={(e) => updateActiveEntry({ date: e.target.value })}
                    className="px-2 py-1 rounded bg-black/5 dark:bg-white/10 font-mono-tabular"
                  />
                  <input
                    value={activeEntry.mood}
                    onChange={(e) => updateActiveEntry({ mood: e.target.value })}
                    placeholder="Mood..."
                    className="px-2.5 py-1 rounded bg-black/5 dark:bg-white/10 w-36"
                  />
                  <div className="flex items-center gap-1 px-2 py-1 rounded bg-black/5 dark:bg-white/10">
                    <MapPin className="w-3 h-3" />
                    <input
                      value={activeEntry.location}
                      onChange={(e) => updateActiveEntry({ location: e.target.value })}
                      placeholder="Location (optional)"
                      className="bg-transparent w-28 focus:outline-none"
                    />
                  </div>
                  <input
                    value={activeEntry.weather}
                    onChange={(e) => updateActiveEntry({ weather: e.target.value })}
                    placeholder="Weather note..."
                    className="px-2 py-1 rounded bg-black/5 dark:bg-white/10 w-32"
                  />
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => updateActiveEntry({ favorite: !activeEntry.favorite })}
                    title="Favorite entry"
                    className="p-1.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <Star className={`w-4 h-4 ${activeEntry.favorite ? 'text-amber-500 fill-amber-500' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveEntry({ bookmarked: !activeEntry.bookmarked })}
                    title="Bookmark entry"
                    className="p-1.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <Bookmark className={`w-4 h-4 ${activeEntry.bookmarked ? 'text-sky-500 fill-sky-500' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHistoryDrawer((v) => !v)}
                    title="Edit history"
                    className="p-1.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <History className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveEntry({ archived: !activeEntry.archived })}
                    title={activeEntry.archived ? 'Unarchive' : 'Archive entry'}
                    className="p-1.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {entryLockedHidden ? (
                <div className="py-12 text-center space-y-3 max-w-sm mx-auto text-xs">
                  <BookLock className="w-10 h-10 mx-auto text-amber-500" />
                  <h3 className="text-base font-bold">This Entry Is Encrypted</h3>
                  <p className="opacity-75">
                    Protected with local PBKDF2 + AES-GCM-256 encryption. Enter your entry passphrase to unlock it for this session.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Entry passphrase / PIN..."
                      className="flex-1 px-3 py-2 rounded-lg bg-black/5 dark:bg-white/10 border border-current/20"
                    />
                    <button
                      type="button"
                      onClick={() => void handleUnlockEntry()}
                      className="px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
                    >
                      Unlock
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      value={activeEntry.title}
                      onChange={(e) => updateActiveEntry({ title: e.target.value })}
                      placeholder="Entry Title..."
                      className={`flex-1 text-xl font-bold bg-transparent focus:outline-none ${privateMode ? 'blur-sm' : ''}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const prompt =
                          DIARY_WRITING_PROMPTS[Math.floor(Math.random() * DIARY_WRITING_PROMPTS.length)];
                        updateActiveEntry({
                          body: `${activeEntry.body ? activeEntry.body + '\n\n' : ''}Prompt: ${prompt}\n`,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/10 text-xs flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Daily Prompt</span>
                    </button>
                  </div>

                  <textarea
                    rows={10}
                    value={activeEntry.body}
                    onChange={(e) => updateActiveEntry({ body: e.target.value })}
                    placeholder="Write freely... use Save Snapshot before big edits to keep version history."
                    className={`w-full bg-transparent leading-7 text-sm focus:outline-none resize-y ${privateMode ? 'blur-sm' : ''}`}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-current/15 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateActiveEntry({}, true)}
                        className="px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/10 font-medium"
                      >
                        Save Snapshot ({activeEntry.history.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDrawPad((v) => !v)}
                        className="px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/10 flex items-center gap-1"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>{showDrawPad ? 'Hide Sketch' : 'Handwriting / Sketch'}</span>
                      </button>
                      <label className="px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/10 flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Attach Media / PDF</span>
                        <input
                          type="file"
                          multiple
                          accept="image/*,video/*,audio/*,.pdf,.txt,.md"
                          onChange={(e) => void handleAttachmentUpload(e.target.files)}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="password"
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value)}
                        placeholder="Entry lock PIN..."
                        className="w-28 px-2 py-1 rounded bg-black/5 dark:bg-white/10"
                      />
                      <button
                        type="button"
                        onClick={() => void handleLockEntry()}
                        className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center gap-1"
                      >
                        <Lock className="w-3 h-3" />
                        <span>Lock</span>
                      </button>
                    </div>
                  </div>

                  {showDrawPad && (
                    <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-current/15 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">Handwriting &amp; Doodle Canvas</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const ctx = drawCanvasRef.current?.getContext('2d');
                              if (ctx && drawCanvasRef.current) {
                                ctx.clearRect(0, 0, drawCanvasRef.current.width, drawCanvasRef.current.height);
                              }
                            }}
                            className="underline"
                          >
                            Clear
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const url = drawCanvasRef.current?.toDataURL('image/png');
                              if (url) updateActiveEntry({ drawingDataUrl: url });
                              setShowDrawPad(false);
                            }}
                            className="px-2.5 py-1 rounded bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]"
                          >
                            Attach Sketch to Page
                          </button>
                        </div>
                      </div>
                      <canvas
                        ref={drawCanvasRef}
                        width={560}
                        height={180}
                        onPointerDown={(e) => {
                          drawingActiveRef.current = true;
                          const rect = e.currentTarget.getBoundingClientRect();
                          const ctx = e.currentTarget.getContext('2d');
                          if (ctx) {
                            ctx.strokeStyle = '#1e293b';
                            ctx.lineWidth = 2.4;
                            ctx.lineCap = 'round';
                            ctx.beginPath();
                            ctx.moveTo(
                              ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
                              ((e.clientY - rect.top) / rect.height) * e.currentTarget.height
                            );
                          }
                        }}
                        onPointerMove={(e) => {
                          if (!drawingActiveRef.current) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          const ctx = e.currentTarget.getContext('2d');
                          if (ctx) {
                            ctx.lineTo(
                              ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
                              ((e.clientY - rect.top) / rect.height) * e.currentTarget.height
                            );
                            ctx.stroke();
                          }
                        }}
                        onPointerUp={() => {
                          drawingActiveRef.current = false;
                        }}
                        className="w-full h-44 bg-amber-50 rounded-lg border border-stone-300 touch-none cursor-crosshair"
                      />
                    </div>
                  )}

                  {activeEntry.drawingDataUrl && (
                    <img
                      src={activeEntry.drawingDataUrl}
                      alt="Handwritten diary sketch"
                      className="max-h-48 rounded-xl border border-current/15 bg-white"
                    />
                  )}

                  {activeEntry.attachments.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                      {activeEntry.attachments.map((att) => {
                        const url = previewUrls[att.id];
                        return (
                          <div key={att.id} className="p-2.5 rounded-xl bg-black/5 dark:bg-white/10 text-xs space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium truncate">{att.name}</span>
                              <span className="font-mono-tabular text-[10px] opacity-70">
                                {Math.max(1, Math.round(att.sizeBytes / 1024))} KB
                              </span>
                            </div>
                            {url && att.kind === 'image' && (
                              <img src={url} alt={att.name} className="w-full h-32 object-cover rounded-lg" />
                            )}
                            {url && att.kind === 'audio' && <audio controls src={url} className="w-full h-8" />}
                            {url && att.kind === 'video' && <video controls src={url} className="w-full h-32 rounded-lg" />}
                            {url && att.kind === 'document' && (
                              <a href={url} download={att.name} className="inline-flex items-center gap-1 underline">
                                <FileText className="w-3.5 h-3.5" />
                                <span>Download Document</span>
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {showHistoryDrawer && activeEntry.history.length > 0 && (
                    <div className="p-3 rounded-xl bg-black/5 dark:bg-white/10 space-y-2 text-xs">
                      <div className="font-semibold">Saved Edit History</div>
                      {activeEntry.history.map((h) => (
                        <div key={h.id} className="flex items-center justify-between gap-2 py-1 border-b border-current/10">
                          <div>
                            <div className="font-medium">{h.title}</div>
                            <div className="text-[10px] opacity-70">{new Date(h.savedAt).toLocaleString()}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateActiveEntry({ title: h.title, body: h.body })}
                            className="px-2 py-1 rounded bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]"
                          >
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-xs opacity-70">Select or create a diary entry to begin writing.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export const PrivateVaultView: React.FC = () => {
  const {
    universe,
    setUniverse,
    vaultUnlocked,
    setupVaultPassphrase,
    unlockVaultPassphrase,
    lockVault,
    addEncryptedVaultItem,
    decryptVaultItemBytes,
    deleteVaultItem,
  } = useUniverse();

  const [passphrase, setPassphrase] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [activeFolderId, setActiveFolderId] = useState(universe.vault.folders[0]?.id || 'vf-docs');
  const [newFolderName, setNewFolderName] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [sensitiveFlag, setSensitiveFlag] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [webAuthnAvail, setWebAuthnAvail] = useState(false);
  const [decryptedPreview, setDecryptedPreview] = useState<{
    item: VaultItemMeta;
    text?: string;
    url?: string;
  } | null>(null);

  useEffect(() => {
    void isWebAuthnSupported().then(setWebAuthnAvail);
  }, []);

  const handleInitOrUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!universe.vault.initialized) {
      if (passphrase.length < 6) {
        setStatusMsg('Use at least 6 characters for your vault passphrase.');
        return;
      }
      if (passphrase !== confirmPass) {
        setStatusMsg('Passphrases do not match.');
        return;
      }
      await setupVaultPassphrase(passphrase);
      setPassphrase('');
      setConfirmPass('');
      setStatusMsg('Encrypted vault created. Passphrase derived with PBKDF2-SHA256 (150k rounds).');
    } else {
      const ok = await unlockVaultPassphrase(passphrase);
      setPassphrase('');
      setStatusMsg(ok ? 'Vault unlocked in memory.' : 'Incorrect vault passphrase.');
    }
  };

  const handleStoreNote = async () => {
    if (!noteTitle.trim() || !noteBody.trim()) return;
    const bytes = new TextEncoder().encode(noteBody);
    await addEncryptedVaultItem({
      folderId: activeFolderId,
      title: noteTitle.trim(),
      kind: 'note',
      mimeType: 'text/plain',
      bytes,
      sensitiveWarning: sensitiveFlag,
    });
    setNoteTitle('');
    setNoteBody('');
    setStatusMsg('Note encrypted locally with AES-GCM-256 and stored in IndexedDB.');
  };

  const handleUploadEncryptedFile = async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      const buf = await file.arrayBuffer();
      const kind: VaultItemMeta['kind'] = file.type.startsWith('image/') ? 'photo' : 'document';
      await addEncryptedVaultItem({
        folderId: activeFolderId,
        title: file.name,
        kind,
        mimeType: file.type || 'application/octet-stream',
        bytes: new Uint8Array(buf),
        sensitiveWarning: sensitiveFlag,
      });
    }
    setStatusMsg(`Encrypted ${files.length} file(s) with AES-GCM-256.`);
  };

  const handleInspectItem = async (item: VaultItemMeta) => {
    const plain = await decryptVaultItemBytes(item);
    if (!plain) {
      setStatusMsg('Unable to decrypt item—ensure vault is unlocked.');
      return;
    }
    if (decryptedPreview?.url) URL.revokeObjectURL(decryptedPreview.url);

    if (item.mimeType.startsWith('text/')) {
      setDecryptedPreview({ item, text: new TextDecoder().decode(plain) });
    } else {
      const copy = new Uint8Array(plain.byteLength);
      copy.set(plain);
      const blob = new Blob([copy.buffer], { type: item.mimeType });
      setDecryptedPreview({ item, url: URL.createObjectURL(blob) });
    }
  };

  const exportEncryptedVaultBackup = async () => {
    const records = await getAllEncryptedVaultRecords();
    const payload = JSON.stringify({
      format: 'OMNIA_ENCRYPTED_VAULT_V1',
      exportedAt: new Date().toISOString(),
      vaultMeta: universe.vault,
      encryptedRecords: records,
    });
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnia-vault-encrypted-${new Date().toISOString().slice(0, 10)}.omnia-vault`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported .omnia-vault encrypted backup (only ciphertext exported).');
  };

  const importEncryptedVaultBackup = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as {
        format?: string;
        vaultMeta?: typeof universe.vault;
        encryptedRecords?: Array<{ id: string; ciphertextBase64: string }>;
      };
      if (parsed.format !== 'OMNIA_ENCRYPTED_VAULT_V1' || !parsed.vaultMeta || !parsed.encryptedRecords) {
        setStatusMsg('Unrecognized .omnia-vault backup file.');
        return;
      }
      for (const rec of parsed.encryptedRecords) {
        await putEncryptedVaultRecord(rec.id, rec.ciphertextBase64);
      }
      setUniverse((p) => ({ ...p, vault: parsed.vaultMeta! }));
      lockVault('Restored encrypted backup');
      setStatusMsg('Restored encrypted vault backup. Enter its passphrase to unlock.');
    } catch {
      setStatusMsg('Invalid vault backup file.');
    }
  };

  const folderItems = universe.vault.items.filter((i) => i.folderId === activeFolderId);

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight flex items-center gap-2">
            <FolderLock className="w-5 h-5 text-[var(--cadence-accent)]" />
            <span>Private Vault &amp; Document Safe</span>
          </h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Genuine Web Crypto PBKDF2-SHA256 + AES-GCM-256 encryption. Decryption keys stay in memory only and auto-clear on timeout.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => void exportEncryptedVaultBackup()}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Encrypted Backup</span>
          </button>
          <label className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1.5 cursor-pointer hover:bg-[var(--cadence-surface-muted)]">
            <Upload className="w-3.5 h-3.5" />
            <span>Restore .omnia-vault</span>
            <input type="file" accept=".omnia-vault,.json" onChange={(e) => void importEncryptedVaultBackup(e.target.files)} className="sr-only" />
          </label>
          {vaultUnlocked && (
            <button
              type="button"
              onClick={() => {
                setDecryptedPreview(null);
                lockVault('Locked by user');
              }}
              className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white font-medium flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Vault Now</span>
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2 rounded-xl bg-[var(--cadence-accent-soft)] text-xs font-medium flex items-center justify-between">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {!vaultUnlocked ? (
        <div className="glass-panel p-6 max-w-lg mx-auto space-y-4 text-xs">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-6 h-6 text-[var(--cadence-accent)]" />
            <div>
              <h3 className="text-base font-bold">
                {universe.vault.initialized ? 'Unlock Encrypted Vault' : 'Create Vault Passphrase'}
              </h3>
              <p className="text-[var(--cadence-text-muted)]">
                Your passphrase is never saved to storage. Without it, stored AES-GCM ciphertext cannot be recovered.
              </p>
            </div>
          </div>

          <form onSubmit={(e) => void handleInitOrUnlock(e)} className="space-y-3">
            <input
              type="password"
              required
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Vault passphrase..."
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            {!universe.vault.initialized && (
              <input
                type="password"
                required
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Confirm vault passphrase..."
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              <span>{universe.vault.initialized ? 'Unlock Private Vault' : 'Initialize AES-GCM-256 Vault'}</span>
            </button>
          </form>

          <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] space-y-1 text-[11px] text-[var(--cadence-text-muted)]">
            <div className="font-semibold text-[var(--cadence-text)] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Client-Side Encryption Guarantees</span>
            </div>
            <p>• Payloads are encrypted inside your browser via Web Crypto (`PBKDF2` + `AES-GCM-256`) with random salt &amp; 96-bit IV per item.</p>
            <p>• Platform biometric authenticator check: {webAuthnAvail ? 'Available on this device (requires initial passphrase registration).' : 'Passphrase mode active in this browser frame.'}</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs items-start">
          {/* Folders & Settings */}
          <div className="lg:col-span-4 glass-panel p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Protected Folders</h3>
              <div className="flex items-center gap-1">
                <label className="text-[11px] text-[var(--cadence-text-muted)]">Auto-Lock:</label>
                <select
                  value={universe.vault.autoLockMinutes}
                  onChange={(e) =>
                    setUniverse((p) => ({
                      ...p,
                      vault: { ...p.vault, autoLockMinutes: Number(e.target.value) },
                    }))
                  }
                  className="px-1.5 py-1 rounded bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
                >
                  <option value={2}>2m</option>
                  <option value={5}>5m</option>
                  <option value={10}>10m</option>
                  <option value={30}>30m</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              {universe.vault.folders.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFolderId(f.id)}
                  className={`w-full text-left p-2.5 rounded-xl border ${
                    activeFolderId === f.id
                      ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                      : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]'
                  }`}
                >
                  <div className="font-semibold">{f.name}</div>
                  <div className="text-[10px] text-[var(--cadence-text-muted)]">{f.permissionNote}</div>
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
              <input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="New vault folder..."
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newFolderName.trim()) return;
                  const id = `vf-${Date.now()}`;
                  setUniverse((p) => ({
                    ...p,
                    vault: {
                      ...p.vault,
                      folders: [...p.vault.folders, { id, name: newFolderName.trim(), permissionNote: 'Owner Encrypted' }],
                    },
                  }));
                  setNewFolderName('');
                  setActiveFolderId(id);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]"
              >
                Add
              </button>
            </div>

            <div className="pt-3 border-t border-[var(--cadence-border)] space-y-2">
              <h4 className="font-semibold">Recent Access Log</h4>
              <div className="max-h-44 overflow-y-auto space-y-1">
                {universe.vault.accessLog.map((l) => (
                  <div key={l.id} className="p-2 rounded-lg bg-[var(--cadence-surface-muted)] text-[11px]">
                    <div className="font-medium">{l.action}</div>
                    <div className="text-[var(--cadence-text-muted)] truncate">{l.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Encrypt & Browse Safe Items */}
          <div className="lg:col-span-8 space-y-4">
            <div className="glass-panel p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Add Encrypted Note or File</h3>
                <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
                  <input type="checkbox" checked={sensitiveFlag} onChange={(e) => setSensitiveFlag(e.target.checked)} className="accent-[var(--cadence-accent)]" />
                  <span>Mark Sensitive Document Warning</span>
                </label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <input
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Confidential note title..."
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                  />
                  <textarea
                    rows={3}
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    placeholder="Recovery codes, private thoughts, policy numbers..."
                    className="w-full p-2.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleStoreNote()}
                    className="w-full py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
                  >
                    Encrypt &amp; Save Note
                  </button>
                </div>

                <label className="p-4 rounded-xl border border-dashed border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)] flex flex-col items-center justify-center text-center gap-2 cursor-pointer hover:border-[var(--cadence-accent)]">
                  <Upload className="w-6 h-6 text-[var(--cadence-accent)]" />
                  <span className="font-semibold">Upload &amp; Encrypt Photos / PDFs / Docs</span>
                  <span className="text-[11px] text-[var(--cadence-text-muted)]">
                    Encrypted with your in-memory AES-GCM-256 key before writing to IndexedDB.
                  </span>
                  <input type="file" multiple onChange={(e) => void handleUploadEncryptedFile(e.target.files)} className="sr-only" />
                </label>
              </div>
            </div>

            {decryptedPreview && (
              <div className="glass-panel p-5 space-y-3 border-[var(--cadence-accent)]/40">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm flex items-center gap-1.5">
                    <Unlock className="w-4 h-4 text-emerald-500" />
                    <span>Decrypted Preview: {decryptedPreview.item.title}</span>
                  </div>
                  <button type="button" onClick={() => setDecryptedPreview(null)} className="underline">
                    Close Preview
                  </button>
                </div>
                {decryptedPreview.text !== undefined && (
                  <pre className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] whitespace-pre-wrap font-sans text-xs">
                    {decryptedPreview.text}
                  </pre>
                )}
                {decryptedPreview.url && decryptedPreview.item.mimeType.startsWith('image/') && (
                  <img src={decryptedPreview.url} alt={decryptedPreview.item.title} className="max-h-72 rounded-xl" />
                )}
                {decryptedPreview.url && !decryptedPreview.item.mimeType.startsWith('image/') && (
                  <a
                    href={decryptedPreview.url}
                    download={decryptedPreview.item.title}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Decrypted File</span>
                  </a>
                )}
              </div>
            )}

            <div className="glass-panel p-5 space-y-2.5">
              <h3 className="text-sm font-semibold">Encrypted Items in Folder ({folderItems.length})</h3>
              {folderItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold flex items-center gap-1.5">
                      {item.sensitiveWarning && <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                      {item.kind === 'photo' ? <ImageIcon className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                      <span className="truncate">{item.title}</span>
                    </div>
                    <div className="text-[11px] text-[var(--cadence-text-muted)] font-mono-tabular">
                      {item.mimeType} · {Math.max(1, Math.round(item.sizeBytes / 1024))} KB · Encrypted {new Date(item.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleInspectItem(item)}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Decrypt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteVaultItem(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {folderItems.length === 0 && (
                <p className="text-[var(--cadence-text-muted)]">No encrypted records stored in this folder yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
