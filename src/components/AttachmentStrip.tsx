import React, { useRef, useState } from 'react';
import {
  Download,
  FileText,
  Image as ImageIcon,
  PenLine,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { StudyAttachment } from '../types';
import {
  classifyAttachmentFile,
  countAttachmentAnnotations,
  createBlankSketchAttachment,
  formatFileSize,
} from '../utils/attachmentHelper';
import { deleteAttachmentBlob, getAttachmentBlob, saveAttachmentBlob } from '../utils/fileVault';
import { AttachmentAnnotatorModal } from './AttachmentAnnotatorModal';

interface AttachmentStripProps {
  attachments: StudyAttachment[];
  onChange: (next: StudyAttachment[]) => void;
  onImportTextIntoNote?: (fileName: string, text: string) => void;
  title?: string;
  compact?: boolean;
}

const MAX_FILE_BYTES = 25 * 1024 * 1024;

async function buildImageThumbnail(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxDim = 480;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      } else {
        URL.revokeObjectURL(url);
        resolve(undefined);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(undefined);
    };
    img.src = url;
  });
}

export const AttachmentStrip: React.FC<AttachmentStripProps> = ({
  attachments,
  onChange,
  onImportTextIntoNote,
  title = 'PDFs, Photos, Notes Files & Handwritten Sheets',
  compact = false,
}) => {
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const notesFileInputRef = useRef<HTMLInputElement | null>(null);

  const [editingAttachment, setEditingAttachment] = useState<StudyAttachment | null>(null);
  const [statusError, setStatusError] = useState<string>('');

  const handleFilesSelected = async (
    files: FileList | null,
    explicitHint?: 'pdf' | 'image' | 'notes-file'
  ) => {
    if (!files || files.length === 0) return;
    setStatusError('');

    const added: StudyAttachment[] = [];
    for (const file of Array.from(files)) {
      if (file.size > MAX_FILE_BYTES) {
        setStatusError(`${file.name} exceeds the 25 MB browser storage limit.`);
        continue;
      }

      const detected = classifyAttachmentFile(file.name, file.type);
      const kind = explicitHint ?? detected;
      const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      await saveAttachmentBlob(id, file);

      let previewDataUrl: string | undefined;
      let textContent: string | undefined;

      if (kind === 'image') {
        previewDataUrl = await buildImageThumbnail(file);
      } else if (kind === 'notes-file') {
        textContent = await file.text();
      }

      added.push({
        id,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        kind,
        createdAt: new Date().toISOString(),
        previewDataUrl,
        textContent,
        strokes: [],
        textPins: [],
        marginNotes: '',
      });
    }

    if (added.length > 0) {
      onChange([...attachments, ...added]);
    }
  };

  const handleCreateSketch = () => {
    const sketch = createBlankSketchAttachment(`Sheet ${attachments.length + 1}`);
    onChange([...attachments, sketch]);
    setEditingAttachment(sketch);
  };

  const handleSaveAnnotated = (updated: StudyAttachment) => {
    const exists = attachments.some((a) => a.id === updated.id);
    if (exists) {
      onChange(attachments.map((a) => (a.id === updated.id ? updated : a)));
    } else {
      onChange([...attachments, updated]);
    }
  };

  const handleDelete = (att: StudyAttachment) => {
    void deleteAttachmentBlob(att.id);
    onChange(attachments.filter((a) => a.id !== att.id));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[var(--cadence-text-muted)]">
          {title} ({attachments.length})
        </span>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] inline-flex items-center gap-1 font-bold"
          >
            <FileText className="w-3.5 h-3.5 text-rose-500" /> + PDF
          </button>
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] inline-flex items-center gap-1 font-bold"
          >
            <ImageIcon className="w-3.5 h-3.5 text-sky-500" /> + Photo
          </button>
          <button
            type="button"
            onClick={() => notesFileInputRef.current?.click()}
            className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] inline-flex items-center gap-1 font-bold"
          >
            <StickyNote className="w-3.5 h-3.5 text-amber-500" /> + Notes File
          </button>
          <button
            type="button"
            onClick={handleCreateSketch}
            className="px-2.5 py-1 rounded-lg bg-[var(--cadence-accent-soft)] text-[var(--cadence-accent)] border border-[var(--cadence-accent)]/30 hover:opacity-90 inline-flex items-center gap-1 font-bold"
          >
            <PenLine className="w-3.5 h-3.5" /> + Write / Sketch
          </button>
        </div>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={pdfInputRef}
        type="file"
        multiple
        accept=".pdf,application/pdf"
        aria-label="Upload PDF file"
        onChange={(e) => {
          void handleFilesSelected(e.target.files, 'pdf');
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={photoInputRef}
        type="file"
        multiple
        accept="image/*"
        aria-label="Upload photo file"
        onChange={(e) => {
          void handleFilesSelected(e.target.files, 'image');
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={notesFileInputRef}
        type="file"
        multiple
        accept=".txt,.md,.markdown,.csv,.json,text/plain,text/markdown"
        aria-label="Upload notes file"
        onChange={(e) => {
          void handleFilesSelected(e.target.files, 'notes-file');
          e.target.value = '';
        }}
        className="hidden"
      />

      {statusError && (
        <p className="text-xs text-red-500 font-bold">{statusError}</p>
      )}

      {attachments.length > 0 && (
        <div
          className={`grid gap-2.5 ${
            compact
              ? 'grid-cols-1 sm:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {attachments.map((att) => {
            const annCount = countAttachmentAnnotations(att);
            return (
              <div
                key={att.id}
                className="rounded-xl border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/60 p-2.5 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {att.previewDataUrl ? (
                    <img
                      src={att.previewDataUrl}
                      alt={att.name}
                      className="w-12 h-12 rounded-lg object-cover border border-[var(--cadence-border)] shrink-0 bg-white"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-solid)] flex items-center justify-center shrink-0">
                      {att.kind === 'pdf' ? (
                        <FileText className="w-5 h-5 text-rose-500" />
                      ) : att.kind === 'sketch' ? (
                        <PenLine className="w-5 h-5 text-[var(--cadence-accent)]" />
                      ) : (
                        <StickyNote className="w-5 h-5 text-amber-500" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate" title={att.name}>
                      {att.name}
                    </div>
                    <div className="text-[11px] text-[var(--cadence-text-muted)]">
                      {att.kind.toUpperCase()}
                      {att.sizeBytes > 0 ? ` · ${formatFileSize(att.sizeBytes)}` : ''}
                      {annCount > 0 ? ` · ${annCount} annotations` : ''}
                    </div>
                    {att.marginNotes?.trim() && (
                      <div className="text-[11px] text-[var(--cadence-text-muted)] truncate mt-0.5">
                        {att.marginNotes}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[var(--cadence-border)] text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingAttachment(att)}
                      className="px-2 py-1 rounded-md bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)] font-bold hover:border-[var(--cadence-accent)] inline-flex items-center gap-1"
                    >
                      <PenLine className="w-3 h-3" />
                      {att.kind === 'pdf'
                        ? 'Open / Write'
                        : att.kind === 'notes-file'
                          ? 'View / Edit'
                          : 'Write on Photo'}
                    </button>

                    {att.kind === 'notes-file' &&
                      att.textContent &&
                      onImportTextIntoNote && (
                        <button
                          type="button"
                          onClick={() =>
                            onImportTextIntoNote(att.name, att.textContent || '')
                          }
                          className="px-2 py-1 rounded-md bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-bold inline-flex items-center gap-0.5"
                        >
                          <Plus className="w-3 h-3" /> Insert
                        </button>
                      )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        const blob = await getAttachmentBlob(att.id);
                        let url: string | null = null;
                        if (blob) {
                          url = URL.createObjectURL(blob);
                        } else if (att.previewDataUrl) {
                          url = att.previewDataUrl;
                        } else if (att.textContent) {
                          url = URL.createObjectURL(new Blob([att.textContent], { type: att.mimeType || 'text/plain' }));
                        }
                        if (!url) return;
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = att.name;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        if (url.startsWith('blob:')) window.setTimeout(() => URL.revokeObjectURL(url!), 1500);
                      }}
                      aria-label={`Download attachment ${att.name}`}
                      className="p-1 rounded hover:bg-[var(--cadence-surface-solid)] text-[var(--cadence-text-muted)]"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(att)}
                      aria-label={`Remove attachment ${att.name}`}
                      className="p-1 rounded text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingAttachment && (
        <AttachmentAnnotatorModal
          attachment={editingAttachment}
          onSave={handleSaveAnnotated}
          onClose={() => setEditingAttachment(null)}
          onInsertTextIntoParent={onImportTextIntoNote}
        />
      )}
    </div>
  );
};
