import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Download,
  Edit3,
  FileText,
  FolderInput,
  Maximize2,
  Minimize2,
  PenLine,
  RotateCw,
  Save,
  Star,
  Tag,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { OmniaFileMeta } from '../../types/omnia';
import { StudyAttachment } from '../../types';
import { formatFileSize } from '../../utils/attachmentHelper';
import { getAttachmentBlob, saveAttachmentBlob } from '../../utils/fileVault';
import { bumpFileVersion, classifyOmniaFileKind } from '../../utils/omniaFiles';
import { AttachmentAnnotatorModal } from '../AttachmentAnnotatorModal';
import { OmniaLoader } from '../MotionPrimitives';

const COLOR_SWATCHES = ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#e11d48', '#8b5cf6'];

interface FileOpenerModalProps {
  file: OmniaFileMeta;
  availableFolders: string[];
  onClose: () => void;
  onMoveToFolder: (fileId: string, folder: string) => void;
  onUpdateFileMeta: (updated: OmniaFileMeta) => void;
}

export const FileOpenerModal: React.FC<FileOpenerModalProps> = ({
  file,
  availableFolders,
  onClose,
  onMoveToFolder,
  onUpdateFileMeta,
}) => {
  const kind = classifyOmniaFileKind(file.name, file.mimeType);
  const [loadingBlob, setLoadingBlob] = useState(true);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadedText, setLoadedText] = useState<string>(file.textContent ?? '');
  const [editingText, setEditingText] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Image controls
  const [zoomPct, setZoomPct] = useState(100);
  const [rotationDeg, setRotationDeg] = useState(0);

  // Inspector state
  const [renameInput, setRenameInput] = useState(file.name);
  const [tagInput, setTagInput] = useState('');
  const [notesInput, setNotesInput] = useState(file.notes ?? '');
  const [savedFeedback, setSavedFeedback] = useState('');

  // Optional handoff to AttachmentAnnotatorModal
  const [annotatorOpen, setAnnotatorOpen] = useState(false);

  useEffect(() => {
    setRenameInput(file.name);
    setNotesInput(file.notes ?? '');
    setLoadedText(file.textContent ?? '');
    setEditingText(false);
    setZoomPct(100);
    setRotationDeg(0);
  }, [file.id]);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setLoadingBlob(true);

    getAttachmentBlob(file.id)
      .then(async (blob) => {
        if (!active) return;
        if (blob) {
          createdUrl = URL.createObjectURL(blob);
          setBlobUrl(createdUrl);
          if (kind === 'text' && !file.textContent) {
            const text = await blob.text();
            if (active) setLoadedText(text);
          }
        } else if (kind === 'text' && file.textContent) {
          const textBlob = new Blob([file.textContent], { type: file.mimeType || 'text/plain' });
          createdUrl = URL.createObjectURL(textBlob);
          setBlobUrl(createdUrl);
        } else {
          setBlobUrl(null);
        }
      })
      .finally(() => {
        if (active) setLoadingBlob(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [file.id, kind, file.mimeType, file.textContent]);

  const isUpload = file.source === 'upload';
  const effectiveImageSrc = blobUrl || file.previewDataUrl || null;

  const flashSaved = (msg: string) => {
    setSavedFeedback(msg);
    window.setTimeout(() => setSavedFeedback(''), 2200);
  };

  const handleSaveTextVersion = async () => {
    const textBlob = new Blob([loadedText], { type: file.mimeType || 'text/plain;charset=utf-8' });
    await saveAttachmentBlob(file.id, textBlob);
    const updated = bumpFileVersion(file, textBlob.size, loadedText);
    onUpdateFileMeta(updated);
    setEditingText(false);
    flashSaved(`Saved v${updated.version}`);
  };

  const handleSaveInspector = () => {
    if (!isUpload) return;
    const cleanName = renameInput.trim() || file.name;
    onUpdateFileMeta({
      ...file,
      name: cleanName,
      notes: notesInput,
    });
    flashSaved('File details saved');
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUpload) return;
    const clean = tagInput.trim().replace(/^#/, '');
    if (!clean) return;
    onUpdateFileMeta({
      ...file,
      tags: Array.from(new Set([...file.tags, clean])),
    });
    setTagInput('');
  };

  const annotatorAdapter: StudyAttachment = {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    sizeBytes: file.sizeBytes,
    kind: kind === 'pdf' ? 'pdf' : kind === 'image' ? 'image' : 'notes-file',
    createdAt: file.createdAt,
    previewDataUrl: file.previewDataUrl,
    textContent: loadedText || file.textContent,
    strokes: [],
    textPins: [],
    marginNotes: file.notes ?? '',
  };

  if (annotatorOpen) {
    return (
      <AttachmentAnnotatorModal
        attachment={annotatorAdapter}
        onSave={(updatedAtt) => {
          onUpdateFileMeta({
            ...file,
            textContent: updatedAtt.textContent ?? file.textContent,
            notes: updatedAtt.marginNotes ?? file.notes,
            previewDataUrl: updatedAtt.previewDataUrl ?? file.previewDataUrl,
          });
          setAnnotatorOpen(false);
          flashSaved('Annotations saved');
        }}
        onClose={() => setAnnotatorOpen(false)}
      />
    );
  }

  const content = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Open file ${file.name}`}
    >
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />

      <div
        className={`relative z-10 w-full ${
          expanded ? 'max-w-[96vw] h-[94vh]' : 'max-w-5xl max-h-[90vh]'
        } glass-panel bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)] rounded-2xl shadow-2xl flex flex-col overflow-hidden`}
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-[var(--cadence-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: file.colorLabel || '#2563eb' }}
            />
            <div className="min-w-0">
              <h3 className="font-bold text-sm truncate">{file.name}</h3>
              <div className="text-[11px] text-[var(--cadence-text-muted)] font-mono-tabular">
                {kind.toUpperCase()} · {formatFileSize(file.sizeBytes)} · Folder: {file.folder} · v{file.version}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {savedFeedback && (
              <span className="px-2 py-1 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold inline-flex items-center gap-1">
                <Check className="w-3 h-3" /> {savedFeedback}
              </span>
            )}

            {(kind === 'pdf' || kind === 'image' || kind === 'text') && (
              <button
                type="button"
                onClick={() => setAnnotatorOpen(true)}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] font-semibold inline-flex items-center gap-1"
              >
                <PenLine className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
                <span>Annotate / Write</span>
              </button>
            )}

            {blobUrl && (
              <a
                href={blobUrl}
                download={file.name}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-label={expanded ? 'Restore viewer size' : 'Expand viewer'}
              className="p-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
            >
              {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close file viewer"
              className="p-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer + Inspector Split */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Primary Content Stage */}
          <div className="lg:col-span-8 p-4 sm:p-5 flex flex-col min-h-[360px] bg-[var(--cadence-surface-muted)]/40">
            {loadingBlob ? (
              <div className="flex-1 flex items-center justify-center py-16">
                <OmniaLoader variant="ring" label={`Opening ${file.name}...`} />
              </div>
            ) : kind === 'pdf' ? (
              blobUrl ? (
                <iframe
                  src={blobUrl}
                  title={file.name}
                  className="w-full flex-1 min-h-[460px] rounded-xl border border-[var(--cadence-border)] bg-white"
                />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center gap-2 text-xs text-[var(--cadence-text-muted)] py-16">
                  <FileText className="w-10 h-10 opacity-50" />
                  <p>PDF binary is stored on another device or session. Re-upload this PDF to view its pages here.</p>
                </div>
              )
            ) : kind === 'image' ? (
              effectiveImageSrc ? (
                <div className="flex-1 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--cadence-text-muted)]">Image Preview</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setZoomPct((z) => Math.max(40, z - 20))}
                        aria-label="Zoom out image"
                        className="p-1.5 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-solid)]"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono-tabular w-11 text-center">{zoomPct}%</span>
                      <button
                        type="button"
                        onClick={() => setZoomPct((z) => Math.min(240, z + 20))}
                        aria-label="Zoom in image"
                        className="p-1.5 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-solid)]"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                        aria-label="Rotate image"
                        className="p-1.5 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-solid)]"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 min-h-[360px] overflow-auto rounded-xl border border-[var(--cadence-border)] bg-black/5 flex items-center justify-center p-4">
                    <img
                      src={effectiveImageSrc}
                      alt={file.name}
                      style={{
                        transform: `scale(${zoomPct / 100}) rotate(${rotationDeg}deg)`,
                        transition: 'transform 160ms ease',
                      }}
                      className="max-h-[440px] rounded-lg object-contain shadow"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-[var(--cadence-text-muted)] py-16">
                  Image preview unavailable in current browser cache.
                </div>
              )
            ) : kind === 'audio' ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 py-16">
                <div className="text-sm font-semibold">{file.name}</div>
                {blobUrl ? (
                  <audio controls src={blobUrl} className="w-full max-w-md" />
                ) : (
                  <p className="text-xs text-[var(--cadence-text-muted)]">Audio file not found in local IndexedDB vault.</p>
                )}
              </div>
            ) : kind === 'video' ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3">
                {blobUrl ? (
                  <video controls src={blobUrl} className="w-full max-h-[480px] rounded-xl bg-black" />
                ) : (
                  <p className="text-xs text-[var(--cadence-text-muted)]">Video file not found in local IndexedDB vault.</p>
                )}
              </div>
            ) : kind === 'text' ? (
              <div className="flex-1 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">Document Content</span>
                  {isUpload && (
                    <div className="flex items-center gap-1.5">
                      {editingText ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleSaveTextVersion()}
                            className="px-3 py-1 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold inline-flex items-center gap-1"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Save as v{file.version + 1}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLoadedText(file.textContent ?? '');
                              setEditingText(false);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)]"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingText(true)}
                          className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-solid)] inline-flex items-center gap-1 font-semibold"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Document</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {editingText ? (
                  <textarea
                    value={loadedText}
                    onChange={(e) => setLoadedText(e.target.value)}
                    rows={18}
                    aria-label="Edit text document content"
                    className="w-full flex-1 p-3.5 rounded-xl bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)] text-xs font-mono-tabular leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--cadence-accent)]"
                  />
                ) : (
                  <pre className="flex-1 min-h-[360px] max-h-[520px] overflow-auto p-4 rounded-xl bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)] text-xs font-mono-tabular whitespace-pre-wrap leading-relaxed">
                    {loadedText || '(Empty document)'}
                  </pre>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 p-8">
                <FileText className="w-12 h-12 text-[var(--cadence-accent)] opacity-80" />
                <div className="space-y-1 max-w-md">
                  <div className="font-semibold text-sm">{file.name}</div>
                  <p className="text-xs text-[var(--cadence-text-muted)]">
                    {file.mimeType || 'Binary document'} ({formatFileSize(file.sizeBytes)}). Download to open in its native desktop app, or add workspace notes &amp; folder tags on the right.
                  </p>
                </div>
                {blobUrl && (
                  <a
                    href={blobUrl}
                    download={file.name}
                    className="px-4 py-2 rounded-xl bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download &amp; Open File</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Right File Organizer & Metadata Inspector */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[var(--cadence-border)] p-4 sm:p-5 space-y-4 text-xs">
            <div className="space-y-1.5">
              <label htmlFor="file-opener-folder-select" className="font-semibold flex items-center gap-1.5">
                <FolderInput className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
                <span>Assigned Folder</span>
              </label>
              <select
                id="file-opener-folder-select"
                value={file.folder}
                onChange={(e) => onMoveToFolder(file.id, e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                {availableFolders.map((folder) => (
                  <option key={folder} value={folder}>
                    {folder}
                  </option>
                ))}
              </select>
            </div>

            {isUpload ? (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="file-opener-rename" className="font-semibold block">
                    File Name
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="file-opener-rename"
                      value={renameInput}
                      onChange={(e) => setRenameInput(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                    />
                    <button
                      type="button"
                      onClick={handleSaveInspector}
                      className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold"
                    >
                      Save
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-semibold">Pin as Favorite</span>
                  <button
                    type="button"
                    onClick={() => onUpdateFileMeta({ ...file, favorite: !file.favorite })}
                    className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 ${
                      file.favorite
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-300 font-semibold'
                        : 'border-[var(--cadence-border)]'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${file.favorite ? 'fill-amber-500 text-amber-500' : ''}`} />
                    <span>{file.favorite ? 'Starred' : 'Star'}</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold block">Color Label</span>
                  <div className="flex items-center gap-2">
                    {COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onUpdateFileMeta({ ...file, colorLabel: hex })}
                        aria-label={`Set color label ${hex}`}
                        className={`w-5 h-5 rounded-full border-2 ${
                          file.colorLabel === hex ? 'border-[var(--cadence-text)] scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
                    <span>Tags</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {file.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] inline-flex items-center gap-1"
                      >
                        <span>{t}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateFileMeta({ ...file, tags: file.tags.filter((x) => x !== t) })
                          }
                          aria-label={`Remove tag ${t}`}
                          className="text-[var(--cadence-text-muted)] hover:text-rose-500"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <form onSubmit={handleAddTag} className="flex gap-1.5">
                    <input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      placeholder="Add tag..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] font-semibold"
                    >
                      Add
                    </button>
                  </form>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="file-opener-notes" className="font-semibold block">
                    File Notes
                  </label>
                  <textarea
                    id="file-opener-notes"
                    rows={4}
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    placeholder="Notes about this file..."
                    className="w-full p-2.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveInspector}
                    className="w-full py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] font-semibold"
                  >
                    Save Notes
                  </button>
                </div>
              </>
            ) : (
              <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)] leading-relaxed">
                Attached from {file.source === 'note' ? 'Notes' : 'Mistake Notebook'}. You can move it into any File Centre folder above or open it in the annotator.
              </div>
            )}

            <div className="pt-2 border-t border-[var(--cadence-border)] space-y-1.5">
              <div className="font-semibold">Version History</div>
              <div className="space-y-1 max-h-28 overflow-y-auto">
                {(file.versionsHistory ?? []).map((v) => (
                  <div
                    key={v.version}
                    className="flex items-center justify-between text-[11px] font-mono-tabular text-[var(--cadence-text-muted)]"
                  >
                    <span>v{v.version}</span>
                    <span>{formatFileSize(v.sizeBytes)}</span>
                    <span>{new Date(v.savedAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
};
