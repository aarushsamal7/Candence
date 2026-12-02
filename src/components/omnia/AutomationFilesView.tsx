import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckSquare,
  Copy,
  Download,
  Edit2,
  ExternalLink,
  File,
  FilePlus2,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  HardDrive,
  LayoutGrid,
  List,
  Play,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
  Upload,
  Workflow,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useOmnia } from '../../context/OmniaContext';
import { AutomationActionType, AutomationTriggerType } from '../../utils/omniaAutomation';
import { OmniaFileMeta } from '../../types/omnia';
import { deleteAttachmentBlob, getAttachmentBlob, saveAttachmentBlob } from '../../utils/fileVault';
import {
  addTagToFiles,
  classifyOmniaFileKind,
  computeFolderCounts,
  filterAndSortOmniaFiles,
  moveFilesToFolder,
  OmniaFileKind,
  OmniaFileSortBy,
  removeFileFolder,
  renameFileFolder,
  resolveFileFolder,
} from '../../utils/omniaFiles';
import { FileOpenerModal } from './FileOpenerModal';

export const AutomationView: React.FC = () => {
  const { omnia, setOmniaState, runAutomationRule } = useOmnia();
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState<AutomationTriggerType>('pomodoro-completed');
  const [action, setAction] = useState<AutomationActionType>('create-notification');
  const [payload, setPayload] = useState('Take a 5-minute hydration stretch');
  const [requiresApproval, setRequiresApproval] = useState(false);

  const createRule = () => {
    if (!name.trim()) return;
    setOmniaState((p) => ({
      ...p,
      automations: [
        {
          id: `auto-${Date.now()}`,
          name: name.trim(),
          description: `When ${trigger.replace(/-/g, ' ')}, run ${action.replace(/-/g, ' ')}`,
          enabled: true,
          requiresApproval,
          trigger,
          conditionSubject: 'all',
          action,
          actionPayload: payload,
          runCount: 0,
        },
        ...p.automations,
      ],
    }), true);
    setName('');
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Personal Automation &amp; Notification Rules</h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Automate cross-module study workflows with trigger conditions, approval gates, dry-run simulations, and quiet delivery rules.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="glass-panel p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Workflow className="w-4 h-4 text-[var(--cadence-accent)]" />
            <span>Create Automation Rule</span>
          </h3>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Rule title"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <label className="block space-y-1">
            <span className="text-[var(--cadence-text-muted)]">Trigger Event</span>
            <select
              value={trigger}
              onChange={(e) => setTrigger(e.target.value as AutomationTriggerType)}
              className="w-full px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="pomodoro-completed">Focus Session Completed</option>
              <option value="task-completed">Task Marked Completed</option>
              <option value="mistake-logged">Mistake Logged</option>
              <option value="event-created">Calendar Event Created</option>
              <option value="manual">Manual Trigger</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[var(--cadence-text-muted)]">Action</span>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value as AutomationActionType)}
              className="w-full px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="create-notification">Send Workspace Alert</option>
              <option value="create-revision-task">Create Revision Task</option>
              <option value="enable-focus-shield">Enable Focus Blocker Lock</option>
              <option value="award-xp">Award Bonus XP</option>
            </select>
          </label>
          <input
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            placeholder="Action text or minutes/XP amount"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={requiresApproval}
              onChange={(e) => setRequiresApproval(e.target.checked)}
              className="accent-[var(--cadence-accent)]"
            />
            <span>Require approval before executing</span>
          </label>
          <button
            type="button"
            onClick={createRule}
            className="w-full py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Rule</span>
          </button>

          <div className="pt-3 border-t border-[var(--cadence-border)] space-y-2">
            <h4 className="font-semibold flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
              <span>Notification Sound &amp; Focus Filter</span>
            </h4>
            <select
              value={omnia.notificationPrefs.soundStyle}
              onChange={(e) =>
                setOmniaState((p) => ({
                  ...p,
                  notificationPrefs: { ...p.notificationPrefs, soundStyle: e.target.value as typeof p.notificationPrefs.soundStyle },
                }))
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="chime">Gentle Chime</option>
              <option value="bell">Crystal Bell</option>
              <option value="warm-chord">Warm Ambient Chord</option>
              <option value="silent">Silent Alerts</option>
            </select>
            <select
              value={omnia.notificationPrefs.focusModeFilter}
              onChange={(e) =>
                setOmniaState((p) => ({
                  ...p,
                  notificationPrefs: { ...p.notificationPrefs, focusModeFilter: e.target.value as typeof p.notificationPrefs.focusModeFilter },
                }))
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="all">Deliver All Alerts</option>
              <option value="study-only">Study &amp; Exam Alerts Only</option>
              <option value="urgent-only">Urgent Deadlines Only</option>
            </select>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <div className="glass-panel p-5 space-y-3">
            <h3 className="text-sm font-semibold">Active &amp; Template Rules</h3>
            <div className="space-y-2.5">
              {omnia.automations.map((r) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={r.enabled}
                        onChange={() =>
                          setOmniaState((p) => ({
                            ...p,
                            automations: p.automations.map((x) =>
                              x.id === r.id ? { ...x, enabled: !x.enabled } : x
                            ),
                          }))
                        }
                        className="accent-[var(--cadence-accent)]"
                      />
                      <span className="font-semibold">{r.name}</span>
                      <span className="font-mono-tabular text-[11px] text-[var(--cadence-text-muted)]">
                        {r.runCount} runs
                      </span>
                    </div>
                    <p className="text-[var(--cadence-text-muted)] mt-1">
                      Trigger: {r.trigger} → Action: {r.action} ({r.actionPayload})
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => runAutomationRule(r.id, true)}
                      className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface)]"
                    >
                      Dry Run
                    </button>
                    <button
                      type="button"
                      onClick={() => runAutomationRule(r.id, false)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] flex items-center gap-1"
                    >
                      <Play className="w-3 h-3" />
                      <span>Run</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setOmniaState((p) => ({
                          ...p,
                          automations: [
                            ...p.automations,
                            { ...r, id: `auto-${Date.now()}`, name: `${r.name} Copy`, runCount: 0 },
                          ],
                        }))
                      }
                      aria-label="Duplicate rule"
                      className="p-1.5 rounded-lg border border-[var(--cadence-border)]"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setOmniaState((p) => ({
                          ...p,
                          automations: p.automations.filter((x) => x.id !== r.id),
                        }))
                      }
                      aria-label="Delete rule"
                      className="p-1.5 rounded-lg text-[var(--cadence-text-muted)] hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel p-5 space-y-2">
            <h3 className="text-sm font-semibold">Execution &amp; Dry-Run Log</h3>
            {omnia.automationLogs.length === 0 ? (
              <p className="text-xs text-[var(--cadence-text-muted)] py-4 text-center">
                No automation runs logged yet. Click Dry Run or Run on any rule above.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
                {omnia.automationLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-lg bg-[var(--cadence-surface-muted)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-semibold">{log.ruleName}</span>
                      <span className="text-[var(--cadence-text-muted)] ml-2">{log.detail}</span>
                    </div>
                    <span className="font-mono-tabular text-[11px] uppercase text-[var(--cadence-accent)] shrink-0">
                      {log.outcome}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const CHOSEN_COLORS = ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#e11d48', '#8b5cf6'];

export const FileMediaCentreView: React.FC = () => {
  const { activeWorkspace } = useApp();
  const { omnia, setOmniaState, logActivity } = useOmnia();
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [uploadTargetFolder, setUploadTargetFolder] = useState<string>('General');
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<OmniaFileKind | 'all'>('all');
  const [sortBy, setSortBy] = useState<OmniaFileSortBy>('newest');
  const [onlyDuplicates, setOnlyDuplicates] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [newFolderName, setNewFolderName] = useState('');
  const [renamingFolder, setRenamingFolder] = useState<string | null>(null);
  const [renameFolderInput, setRenameFolderInput] = useState('');
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);
  const [dropActive, setDropActive] = useState(false);

  const [openedFileId, setOpenedFileId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkMoveFolder, setBulkMoveFolder] = useState<string>('General');
  const [bulkTagInput, setBulkTagInput] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // New note/text file creator state
  const [creatingDoc, setCreatingDoc] = useState(false);
  const [newDocName, setNewDocName] = useState('study-summary.md');
  const [newDocContent, setNewDocContent] = useState('# Study Summary\n\nKey concepts and formulas:\n');

  const overrides = omnia.fileFolderOverrides ?? {};

  // Combine uploaded files + attachments from Notes and Mistakes into one unified index
  const unifiedFiles = useMemo<OmniaFileMeta[]>(() => {
    const noteFiles: OmniaFileMeta[] = activeWorkspace.notes.flatMap((n) =>
      (n.attachments ?? []).map((att) => ({
        id: att.id,
        name: att.name,
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        folder: resolveFileFolder({ id: att.id, folder: 'Notes Attachments' }, overrides),
        tags: [n.subject, 'note'],
        rating: 4,
        colorLabel: '#3b82f6',
        version: 1,
        versionsHistory: [{ version: 1, savedAt: att.createdAt, sizeBytes: att.sizeBytes }],
        createdAt: att.createdAt,
        source: 'note' as const,
        previewDataUrl: att.previewDataUrl,
        textContent: att.textContent,
      }))
    );

    const mistakeFiles: OmniaFileMeta[] = activeWorkspace.mistakes.flatMap((m) =>
      (m.attachments ?? []).map((att) => ({
        id: att.id,
        name: att.name,
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        folder: resolveFileFolder({ id: att.id, folder: 'Mistake Attachments' }, overrides),
        tags: [m.subject, 'mistake'],
        rating: 5,
        colorLabel: '#f59e0b',
        version: 1,
        versionsHistory: [{ version: 1, savedAt: att.createdAt, sizeBytes: att.sizeBytes }],
        createdAt: att.createdAt,
        source: 'mistake' as const,
        previewDataUrl: att.previewDataUrl,
        textContent: att.textContent,
      }))
    );

    return [...omnia.files, ...noteFiles, ...mistakeFiles];
  }, [omnia.files, activeWorkspace.notes, activeWorkspace.mistakes, overrides]);

  const allFolderList = useMemo(
    () => Array.from(new Set([...omnia.fileFolders, 'Notes Attachments', 'Mistake Attachments'])),
    [omnia.fileFolders]
  );

  const duplicateKeys = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of unifiedFiles) {
      const key = `${f.name.toLowerCase()}_${f.sizeBytes}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return new Set(Array.from(counts.entries()).filter(([, c]) => c > 1).map(([k]) => k));
  }, [unifiedFiles]);

  const filteredFiles = useMemo(
    () =>
      filterAndSortOmniaFiles(unifiedFiles, {
        folder: selectedFolder,
        query: search,
        kind: kindFilter,
        sortBy,
        onlyDuplicates,
        duplicateKeys,
      }),
    [unifiedFiles, selectedFolder, search, kindFilter, sortBy, onlyDuplicates, duplicateKeys]
  );

  const folderCounts = useMemo(
    () => computeFolderCounts(unifiedFiles, allFolderList),
    [unifiedFiles, allFolderList]
  );

  const totalBytes = unifiedFiles.reduce((acc, f) => acc + f.sizeBytes, 0);
  const openedFile = useMemo(
    () => unifiedFiles.find((f) => f.id === openedFileId) ?? null,
    [unifiedFiles, openedFileId]
  );

  const notify = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice(null), 3000);
  };

  const handleUploadFiles = async (fileList: FileList | null, explicitFolder?: string) => {
    if (!fileList || fileList.length === 0) return;
    const destFolder =
      explicitFolder ||
      (selectedFolder !== 'All' &&
      selectedFolder !== 'Starred' &&
      selectedFolder !== 'Notes Attachments' &&
      selectedFolder !== 'Mistake Attachments'
        ? selectedFolder
        : uploadTargetFolder);

    const added: OmniaFileMeta[] = [];
    for (const file of Array.from(fileList)) {
      const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveAttachmentBlob(id, file);
      let previewDataUrl: string | undefined;
      let textContent: string | undefined;
      const kind = classifyOmniaFileKind(file.name, file.type);
      if (kind === 'image' && file.size < 2_500_000) {
        previewDataUrl = await new Promise<string>((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.readAsDataURL(file);
        });
      } else if (kind === 'text' && file.size < 2_000_000) {
        textContent = await file.text();
      }
      const now = new Date().toISOString();
      added.push({
        id,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        folder: destFolder || 'General',
        tags: ['vault'],
        rating: 0,
        colorLabel: '#2563eb',
        version: 1,
        versionsHistory: [{ version: 1, savedAt: now, sizeBytes: file.size }],
        createdAt: now,
        source: 'upload',
        previewDataUrl,
        textContent,
      });
    }
    setOmniaState(
      (p) => ({
        ...p,
        fileFolders: Array.from(new Set([...p.fileFolders, destFolder || 'General'])),
        files: [...added, ...p.files],
      }),
      true
    );
    logActivity('Files Uploaded', `${added.length} file(s) added to "${destFolder}"`, 'File Centre');
    notify(`Uploaded ${added.length} file(s) into "${destFolder}".`);
  };

  const handleCreateFolder = () => {
    const clean = newFolderName.trim();
    if (!clean) return;
    setOmniaState((p) => ({
      ...p,
      fileFolders: Array.from(new Set([...p.fileFolders, clean])),
    }));
    setUploadTargetFolder(clean);
    setBulkMoveFolder(clean);
    setNewFolderName('');
    notify(`Created folder "${clean}".`);
  };

  const handleCreateTextDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newDocName.trim() || 'untitled-note.md';
    const destFolder =
      selectedFolder !== 'All' &&
      selectedFolder !== 'Starred' &&
      selectedFolder !== 'Notes Attachments' &&
      selectedFolder !== 'Mistake Attachments'
        ? selectedFolder
        : uploadTargetFolder;
    const blob = new Blob([newDocContent], { type: 'text/markdown;charset=utf-8' });
    const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await saveAttachmentBlob(id, blob);
    const now = new Date().toISOString();
    const meta: OmniaFileMeta = {
      id,
      name: cleanName,
      mimeType: cleanName.endsWith('.md') ? 'text/markdown' : 'text/plain',
      sizeBytes: blob.size,
      folder: destFolder || 'General',
      tags: ['document'],
      rating: 0,
      colorLabel: '#0ea5e9',
      version: 1,
      versionsHistory: [{ version: 1, savedAt: now, sizeBytes: blob.size }],
      createdAt: now,
      source: 'upload',
      textContent: newDocContent,
    };
    setOmniaState((p) => ({ ...p, files: [meta, ...p.files] }), true);
    setCreatingDoc(false);
    setOpenedFileId(id);
    notify(`Created and opened "${cleanName}" in "${destFolder}".`);
  };

  const handleMoveIdsToFolder = (ids: string[], targetFolder: string) => {
    if (ids.length === 0) return;
    setOmniaState(
      (p) => {
        const res = moveFilesToFolder(p.files, p.fileFolderOverrides ?? {}, ids, targetFolder);
        return {
          ...p,
          fileFolders: Array.from(new Set([...p.fileFolders, targetFolder])),
          files: res.files,
          fileFolderOverrides: res.fileFolderOverrides,
        };
      },
      true
    );
    logActivity('Files Organized', `Moved ${ids.length} file(s) to "${targetFolder}"`, 'File Centre');
    notify(`Moved ${ids.length} file(s) to "${targetFolder}".`);
  };

  const handleDownloadSingle = async (file: OmniaFileMeta) => {
    const blob = await getAttachmentBlob(file.id);
    let url: string | null = null;
    if (blob) {
      url = URL.createObjectURL(blob);
    } else if (file.previewDataUrl) {
      url = file.previewDataUrl;
    } else if (file.textContent !== undefined) {
      url = URL.createObjectURL(new Blob([file.textContent], { type: file.mimeType || 'text/plain' }));
    }
    if (!url) {
      notify(`Binary for "${file.name}" is not cached in this browser.`);
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (url.startsWith('blob:')) {
      window.setTimeout(() => URL.revokeObjectURL(url!), 1500);
    }
  };

  const handleBulkDownload = async () => {
    const chosen = unifiedFiles.filter((f) => selectedIds.includes(f.id));
    for (const f of chosen) {
      await handleDownloadSingle(f);
    }
    notify(`Started download for ${chosen.length} chosen file(s).`);
  };

  const handleBulkDeleteUploads = () => {
    const uploadIds = new Set(omnia.files.map((f) => f.id));
    const deletable = selectedIds.filter((id) => uploadIds.has(id));
    for (const id of deletable) {
      void deleteAttachmentBlob(id);
    }
    setOmniaState(
      (p) => ({
        ...p,
        files: p.files.filter((f) => !deletable.includes(f.id)),
      }),
      true
    );
    setSelectedIds([]);
    notify(`Deleted ${deletable.length} uploaded vault file(s).`);
  };

  const chosenUploadCount = selectedIds.filter((id) => omnia.files.some((f) => f.id === id)).length;

  return (
    <div
      className="space-y-5"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDropActive(true);
        }
      }}
      onDragLeave={() => setDropActive(false)}
      onDrop={(e) => {
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          e.preventDefault();
          setDropActive(false);
          void handleUploadFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Header + Choose Files & Destination Folder */}
      <div
        className={`glass-panel p-5 flex flex-wrap items-center justify-between gap-4 transition-colors ${
          dropActive ? 'ring-2 ring-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]' : ''
        }`}
      >
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Digital File &amp; Folder Organizer</h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Choose files into custom folders, drag or bulk-organize chosen files, and open PDFs, photos, notes, and media right inside Cadence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]">
            <FolderInput className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
            <label htmlFor="upload-dest-folder" className="text-[var(--cadence-text-muted)]">
              Upload to:
            </label>
            <select
              id="upload-dest-folder"
              value={uploadTargetFolder}
              onChange={(e) => setUploadTargetFolder(e.target.value)}
              className="bg-transparent font-semibold focus:outline-none"
            >
              {omnia.fileFolders.map((folder) => (
                <option key={folder} value={folder}>
                  {folder}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setCreatingDoc((v) => !v)}
            className="px-3 py-2 rounded-xl border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] font-medium inline-flex items-center gap-1.5"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
            <span>New Text File</span>
          </button>

          <label className="px-3.5 py-2 rounded-xl bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Choose Files</span>
            <input
              type="file"
              multiple
              aria-label="Choose files to upload"
              onChange={(e) => {
                void handleUploadFiles(e.target.files, uploadTargetFolder);
                e.target.value = '';
              }}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {statusNotice && (
        <div className="px-4 py-2.5 rounded-xl bg-[var(--cadence-accent-soft)] border border-[var(--cadence-accent)]/30 text-xs font-medium flex items-center justify-between">
          <span>{statusNotice}</span>
          <button type="button" onClick={() => setStatusNotice(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {creatingDoc && (
        <form onSubmit={(e) => void handleCreateTextDoc(e)} className="glass-panel p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">Create New Openable Document in &ldquo;{uploadTargetFolder}&rdquo;</span>
            <button type="button" onClick={() => setCreatingDoc(false)} className="text-[var(--cadence-text-muted)] underline">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              value={newDocName}
              onChange={(e) => setNewDocName(e.target.value)}
              placeholder="Filename (e.g. revision-notes.md)"
              aria-label="New document filename"
              className="px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <select
              value={uploadTargetFolder}
              onChange={(e) => setUploadTargetFolder(e.target.value)}
              aria-label="New document folder"
              className="px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              {omnia.fileFolders.map((folder) => (
                <option key={folder} value={folder}>
                  Folder: {folder}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold"
            >
              Create &amp; Open File
            </button>
          </div>
          <textarea
            rows={4}
            value={newDocContent}
            onChange={(e) => setNewDocContent(e.target.value)}
            placeholder="Write markdown, study notes, CSV, or code..."
            className="w-full p-3 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
          />
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Left Folder Tree */}
        <div className="glass-panel p-4 space-y-4 text-xs">
          <div className="space-y-1">
            <div className="font-semibold text-[var(--cadence-text-muted)] px-2 pb-1 flex items-center justify-between">
              <span>Folders</span>
              <span className="font-mono-tabular">{allFolderList.length}</span>
            </div>

            {(['All', 'Starred', ...allFolderList] as string[]).map((folder) => {
              const isCustom =
                omnia.fileFolders.includes(folder) && folder !== 'General';
              const isDropTarget =
                folder !== 'All' && folder !== 'Starred';
              const count = folderCounts[folder] ?? 0;

              return (
                <div
                  key={folder}
                  onDragOver={(e) => {
                    if (!isDropTarget) return;
                    e.preventDefault();
                    setDragOverFolder(folder);
                  }}
                  onDragLeave={() => setDragOverFolder(null)}
                  onDrop={(e) => {
                    if (!isDropTarget) return;
                    e.preventDefault();
                    setDragOverFolder(null);
                    const draggedId = e.dataTransfer.getData('text/omnia-file-id');
                    if (draggedId) {
                      const ids = selectedIds.includes(draggedId) ? selectedIds : [draggedId];
                      handleMoveIdsToFolder(ids, folder);
                    }
                  }}
                  className={`group flex items-center justify-between gap-1 rounded-lg transition-colors ${
                    dragOverFolder === folder ? 'ring-2 ring-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]' : ''
                  }`}
                >
                  {renamingFolder === folder ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const res = renameFileFolder(
                          omnia.fileFolders,
                          omnia.files,
                          overrides,
                          folder,
                          renameFolderInput
                        );
                        setOmniaState((p) => ({ ...p, ...res }), true);
                        if (selectedFolder === folder && renameFolderInput.trim()) {
                          setSelectedFolder(renameFolderInput.trim());
                        }
                        setRenamingFolder(null);
                      }}
                      className="flex-1 flex gap-1 p-1"
                    >
                      <input
                        autoFocus
                        value={renameFolderInput}
                        onChange={(e) => setRenameFolderInput(e.target.value)}
                        className="flex-1 min-w-0 px-2 py-1 rounded bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)]"
                      />
                      <button type="submit" className="px-2 py-1 rounded bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]">
                        OK
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedFolder(folder)}
                        className={`flex-1 text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 min-w-0 ${
                          selectedFolder === folder
                            ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold'
                            : 'hover:bg-[var(--cadence-surface-muted)]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          {folder === 'Starred' ? (
                            <Star className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Folder className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          )}
                          <span className="truncate">{folder}</span>
                        </span>
                        <span className="font-mono-tabular text-[11px] opacity-80 shrink-0">{count}</span>
                      </button>

                      {isCustom && (
                        <div className="hidden group-hover:flex items-center gap-0.5 pr-1">
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingFolder(folder);
                              setRenameFolderInput(folder);
                            }}
                            aria-label={`Rename folder ${folder}`}
                            className="p-1 rounded hover:bg-[var(--cadence-surface-muted)]"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = removeFileFolder(
                                omnia.fileFolders,
                                omnia.files,
                                overrides,
                                folder
                              );
                              setOmniaState((p) => ({ ...p, ...res }), true);
                              if (selectedFolder === folder) setSelectedFolder('All');
                              notify(`Removed folder "${folder}". Files moved to "General".`);
                            }}
                            aria-label={`Delete folder ${folder}`}
                            className="p-1 rounded text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Create Folder */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateFolder();
            }}
            className="flex gap-1.5 pt-2 border-t border-[var(--cadence-border)]"
          >
            <input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="New folder name..."
              aria-label="New folder name"
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <button
              type="submit"
              aria-label="Create folder"
              className="p-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold">
              <HardDrive className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
              <span>Local Storage Usage</span>
            </div>
            <div className="font-mono-tabular">
              {unifiedFiles.length} items · {(totalBytes / 1024).toFixed(1)} KB
            </div>
            {duplicateKeys.size > 0 && (
              <button
                type="button"
                onClick={() => setOnlyDuplicates((d) => !d)}
                className="text-amber-600 dark:text-amber-400 underline text-left"
              >
                {onlyDuplicates
                  ? 'Showing duplicates (click to show all)'
                  : `${duplicateKeys.size} duplicate signature(s) — filter`}
              </button>
            )}
          </div>
        </div>

        {/* Right File Browser + Advanced Chosen Files Toolbar */}
        <div className="lg:col-span-3 glass-panel p-5 space-y-4">
          {/* Search, Type Filter, Sort & Select All */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]">
                <Search className="w-3.5 h-3.5 text-[var(--cadence-text-muted)]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, folder, tag..."
                  aria-label="Search files"
                  className="bg-transparent focus:outline-none w-44"
                />
              </div>

              <select
                value={kindFilter}
                onChange={(e) => setKindFilter(e.target.value as OmniaFileKind | 'all')}
                aria-label="Filter by file type"
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="all">All Types</option>
                <option value="pdf">PDFs</option>
                <option value="image">Photos &amp; Images</option>
                <option value="text">Text &amp; Markdown</option>
                <option value="audio">Audio</option>
                <option value="video">Video</option>
                <option value="document">Office Docs</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as OmniaFileSortBy)}
                aria-label="Sort files"
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="newest">Sort: Newest</option>
                <option value="name">Sort: Name A–Z</option>
                <option value="size">Sort: Largest First</option>
                <option value="rating">Sort: Highest Rated</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (selectedIds.length === filteredFiles.length && filteredFiles.length > 0) {
                    setSelectedIds([]);
                  } else {
                    setSelectedIds(filteredFiles.map((f) => f.id));
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] inline-flex items-center gap-1 font-medium"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>
                  {selectedIds.length === filteredFiles.length && filteredFiles.length > 0
                    ? 'Clear Selection'
                    : 'Select All'}
                </span>
              </button>

              <div className="flex items-center rounded-lg border border-[var(--cadence-border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`p-1.5 ${viewMode === 'grid' ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]' : ''}`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={`p-1.5 ${viewMode === 'list' ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]' : ''}`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Advanced Options for Chosen Files Toolbar */}
          {selectedIds.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[var(--cadence-accent-soft)] border border-[var(--cadence-accent)]/30 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold flex items-center gap-2">
                  <span>{selectedIds.length} Chosen File(s)</span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-[11px] underline font-normal"
                  >
                    Deselect
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleBulkDownload()}
                    className="px-2.5 py-1 rounded-lg bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)] font-medium inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Chosen</span>
                  </button>
                  {chosenUploadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleBulkDeleteUploads}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-300 font-semibold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete ({chosenUploadCount})</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--cadence-border)]">
                {/* Put chosen files into folder */}
                <div className="flex items-center gap-1.5">
                  <label htmlFor="bulk-move-folder-select" className="font-medium">
                    Put in Folder:
                  </label>
                  <select
                    id="bulk-move-folder-select"
                    value={bulkMoveFolder}
                    onChange={(e) => setBulkMoveFolder(e.target.value)}
                    className="px-2 py-1 rounded-lg bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)]"
                  >
                    {omnia.fileFolders.map((folder) => (
                      <option key={folder} value={folder}>
                        {folder}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleMoveIdsToFolder(selectedIds, bulkMoveFolder)}
                    className="px-2.5 py-1 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold"
                  >
                    Move Chosen
                  </button>
                </div>

                {/* Add Tag to chosen files */}
                {chosenUploadCount > 0 && (
                  <>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!bulkTagInput.trim()) return;
                        setOmniaState(
                          (p) => ({
                            ...p,
                            files: addTagToFiles(p.files, selectedIds, bulkTagInput),
                          }),
                          true
                        );
                        notify(`Added tag "${bulkTagInput.trim()}" to chosen files.`);
                        setBulkTagInput('');
                      }}
                      className="flex items-center gap-1"
                    >
                      <Tag className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
                      <input
                        value={bulkTagInput}
                        onChange={(e) => setBulkTagInput(e.target.value)}
                        placeholder="Tag chosen..."
                        className="w-28 px-2 py-1 rounded-lg bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)]"
                      />
                      <button
                        type="submit"
                        className="px-2 py-1 rounded-lg bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)] font-medium"
                      >
                        Apply
                      </button>
                    </form>

                    {/* Color Label Swatches */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[var(--cadence-text-muted)]">Label:</span>
                      {CHOSEN_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Color label ${hex} for chosen files`}
                          onClick={() => {
                            const idSet = new Set(selectedIds);
                            setOmniaState((p) => ({
                              ...p,
                              files: p.files.map((x) =>
                                idSet.has(x.id) ? { ...x, colorLabel: hex } : x
                              ),
                            }));
                          }}
                          className="w-4 h-4 rounded-full border border-white/60 shadow-sm"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const idSet = new Set(selectedIds);
                        setOmniaState((p) => ({
                          ...p,
                          files: p.files.map((x) =>
                            idSet.has(x.id) ? { ...x, favorite: true } : x
                          ),
                        }));
                        notify('Starred chosen files.');
                      }}
                      className="px-2 py-1 rounded-lg bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)] inline-flex items-center gap-1 font-medium"
                    >
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      <span>Star Chosen</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {filteredFiles.length === 0 ? (
            <div className="py-16 text-center text-xs text-[var(--cadence-text-muted)] border border-dashed border-[var(--cadence-border)] rounded-xl space-y-2">
              <p>
                No files in &ldquo;{selectedFolder}&rdquo; yet. Drag &amp; drop files here, click{' '}
                <strong>Choose Files</strong>, or create a new text document.
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredFiles.map((f) => {
                const isDup = duplicateKeys.has(`${f.name.toLowerCase()}_${f.sizeBytes}`);
                const isSelected = selectedIds.includes(f.id);
                return (
                  <div
                    key={f.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/omnia-file-id', f.id);
                    }}
                    onDoubleClick={() => setOpenedFileId(f.id)}
                    className={`p-3.5 rounded-xl border transition-colors flex flex-col justify-between gap-2.5 text-xs ${
                      isSelected
                        ? 'bg-[var(--cadence-accent-soft)] border-[var(--cadence-accent)]'
                        : 'bg-[var(--cadence-surface-muted)] border-[var(--cadence-border)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          aria-label={`Select ${f.name}`}
                          onChange={() =>
                            setSelectedIds((ids) =>
                              ids.includes(f.id) ? ids.filter((x) => x !== f.id) : [...ids, f.id]
                            )
                          }
                          className="mt-1 accent-[var(--cadence-accent)]"
                        />

                        {f.previewDataUrl ? (
                          <img
                            src={f.previewDataUrl}
                            alt={f.name}
                            className="w-10 h-10 rounded-lg object-cover border border-[var(--cadence-border)] shrink-0 bg-white"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)] flex items-center justify-center shrink-0">
                            <File className="w-4 h-4" style={{ color: f.colorLabel || 'var(--cadence-accent)' }} />
                          </div>
                        )}

                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setOpenedFileId(f.id)}
                            className="font-semibold truncate block text-left hover:text-[var(--cadence-accent)] hover:underline max-w-full"
                            title={`Open ${f.name}`}
                          >
                            {f.name}
                          </button>
                          <div className="text-[11px] text-[var(--cadence-text-muted)] font-mono-tabular">
                            {(f.sizeBytes / 1024).toFixed(1)} KB · v{f.version}
                            {isDup && ' · Duplicate'}
                          </div>
                          {f.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {f.tags.slice(0, 3).map((t) => (
                                <span
                                  key={t}
                                  className="px-1.5 py-0.5 rounded bg-[var(--cadence-surface-solid)] text-[10px] text-[var(--cadence-text-muted)]"
                                >
                                  #{t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {f.source === 'upload' && (
                        <button
                          type="button"
                          onClick={() =>
                            setOmniaState((p) => ({
                              ...p,
                              files: p.files.map((x) =>
                                x.id === f.id ? { ...x, favorite: !x.favorite } : x
                              ),
                            }))
                          }
                          aria-label={`Favorite ${f.name}`}
                          className="p-1 rounded hover:bg-[var(--cadence-surface-solid)] shrink-0"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              f.favorite ? 'text-amber-500 fill-amber-500' : 'text-[var(--cadence-text-muted)]'
                            }`}
                          />
                        </button>
                      )}
                    </div>

                    {/* Per-file Folder Switcher + Open + Download */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--cadence-border)]">
                      <select
                        value={f.folder}
                        aria-label={`Folder for ${f.name}`}
                        onChange={(e) => handleMoveIdsToFolder([f.id], e.target.value)}
                        className="max-w-[140px] px-2 py-1 rounded-md bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)] text-[11px]"
                      >
                        {allFolderList.map((folder) => (
                          <option key={folder} value={folder}>
                            {folder}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1.5">
                        {f.source === 'upload' && (
                          <div className="flex items-center gap-0.5 mr-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() =>
                                  setOmniaState((p) => ({
                                    ...p,
                                    files: p.files.map((x) => (x.id === f.id ? { ...x, rating: star } : x)),
                                  }))
                                }
                                aria-label={`Rate ${star} stars`}
                              >
                                <Star
                                  className={`w-3 h-3 ${
                                    star <= f.rating ? 'text-amber-500 fill-amber-500' : 'text-[var(--cadence-text-muted)]'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDownloadSingle(f)}
                          aria-label={`Download ${f.name}`}
                          className="p-1.5 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-solid)] hover:border-[var(--cadence-accent)]"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenedFileId(f.id)}
                          aria-label={`Open ${f.name}`}
                          className="px-2.5 py-1 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold inline-flex items-center gap-1"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto border border-[var(--cadence-border)] rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)] border-b border-[var(--cadence-border)]">
                  <tr>
                    <th className="p-2.5 w-8">Sel</th>
                    <th className="p-2.5">Name</th>
                    <th className="p-2.5">Folder</th>
                    <th className="p-2.5">Size</th>
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cadence-border)]">
                  {filteredFiles.map((f) => (
                    <tr key={f.id} className="hover:bg-[var(--cadence-surface-muted)]/60">
                      <td className="p-2.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(f.id)}
                          aria-label={`Select ${f.name}`}
                          onChange={() =>
                            setSelectedIds((ids) =>
                              ids.includes(f.id) ? ids.filter((x) => x !== f.id) : [...ids, f.id]
                            )
                          }
                          className="accent-[var(--cadence-accent)]"
                        />
                      </td>
                      <td className="p-2.5 font-semibold">
                        <button
                          type="button"
                          onClick={() => setOpenedFileId(f.id)}
                          className="hover:text-[var(--cadence-accent)] hover:underline inline-flex items-center gap-1.5"
                        >
                          <span>{f.name}</span>
                          <ExternalLink className="w-3 h-3 opacity-60" />
                        </button>
                      </td>
                      <td className="p-2.5">
                        <select
                          value={f.folder}
                          aria-label={`Folder for ${f.name}`}
                          onChange={(e) => handleMoveIdsToFolder([f.id], e.target.value)}
                          className="px-2 py-1 rounded bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                        >
                          {allFolderList.map((folder) => (
                            <option key={folder} value={folder}>
                              {folder}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2.5 font-mono-tabular text-[var(--cadence-text-muted)]">
                        {(f.sizeBytes / 1024).toFixed(1)} KB
                      </td>
                      <td className="p-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDownloadSingle(f)}
                            aria-label={`Download ${f.name}`}
                            className="p-1 rounded border border-[var(--cadence-border)]"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenedFileId(f.id)}
                            className="px-2.5 py-1 rounded bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold"
                          >
                            Open
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {openedFile && (
        <FileOpenerModal
          file={openedFile}
          availableFolders={omnia.fileFolders}
          onClose={() => setOpenedFileId(null)}
          onMoveToFolder={(fileId, folder) => handleMoveIdsToFolder([fileId], folder)}
          onUpdateFileMeta={(updated) => {
            if (updated.source === 'upload') {
              setOmniaState(
                (p) => ({
                  ...p,
                  files: p.files.map((x) => (x.id === updated.id ? updated : x)),
                }),
                true
              );
            }
          }}
        />
      )}
    </div>
  );
};
