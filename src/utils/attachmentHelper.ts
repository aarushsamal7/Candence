import { StudyAttachment, StudyAttachmentKind } from '../types';

export function classifyAttachmentFile(fileName: string, mimeType: string): StudyAttachmentKind {
  const lower = fileName.toLowerCase();
  const mime = mimeType.toLowerCase();
  if (mime === 'application/pdf' || lower.endsWith('.pdf')) {
    return 'pdf';
  }
  if (
    mime.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif|bmp|svg)$/.test(lower)
  ) {
    return 'image';
  }
  return 'notes-file';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isAnnotatableAttachment(kind: StudyAttachmentKind): boolean {
  return kind === 'image' || kind === 'pdf' || kind === 'sketch';
}

export function countAttachmentAnnotations(att: StudyAttachment): number {
  const strokesCount = att.strokes?.length ?? 0;
  const pinsCount = att.textPins?.length ?? 0;
  const marginCount = att.marginNotes?.trim() ? 1 : 0;
  return strokesCount + pinsCount + marginCount;
}

export function mergeImportedTextIntoNote(
  existingContent: string,
  fileName: string,
  importedText: string
): string {
  const trimmedImport = importedText.trim();
  if (!trimmedImport) return existingContent;
  const header = `## Imported from ${fileName}`;
  if (!existingContent.trim()) {
    return `${header}\n\n${trimmedImport}`;
  }
  return `${existingContent.trimEnd()}\n\n${header}\n\n${trimmedImport}`;
}

export function createBlankSketchAttachment(title = 'Handwritten Sheet'): StudyAttachment {
  return {
    id: `att-sketch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${title.trim() || 'Handwritten Sheet'}.png`,
    mimeType: 'image/png',
    sizeBytes: 0,
    kind: 'sketch',
    createdAt: new Date().toISOString(),
    strokes: [],
    textPins: [],
    marginNotes: '',
  };
}
