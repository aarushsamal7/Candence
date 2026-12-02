import { OmniaFileMeta } from '../types/omnia';

export type OmniaFileKind = 'pdf' | 'image' | 'text' | 'audio' | 'video' | 'document' | 'other';
export type OmniaFileSortBy = 'newest' | 'name' | 'size' | 'rating';

export const SYSTEM_FILE_FOLDERS = ['General', 'Notes Attachments', 'Mistake Attachments'] as const;

export function classifyOmniaFileKind(fileName: string, mimeType: string): OmniaFileKind {
  const lower = fileName.toLowerCase();
  const mime = mimeType.toLowerCase();
  if (mime === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf';
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg|avif)$/.test(lower)) {
    return 'image';
  }
  if (mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/.test(lower)) {
    return 'audio';
  }
  if (mime.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/.test(lower)) {
    return 'video';
  }
  if (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    mime === 'application/xml' ||
    /\.(txt|md|markdown|csv|json|ts|tsx|js|jsx|py|html|css|xml|yaml|yml|log)$/.test(lower)
  ) {
    return 'text';
  }
  if (
    /\.(docx?|xlsx?|pptx?|odt|ods|odp|rtf|pages|numbers|key)$/.test(lower) ||
    mime.includes('wordprocessingml') ||
    mime.includes('spreadsheetml') ||
    mime.includes('presentationml')
  ) {
    return 'document';
  }
  return 'other';
}

export function isEditableTextFile(fileName: string, mimeType: string): boolean {
  return classifyOmniaFileKind(fileName, mimeType) === 'text';
}

export function resolveFileFolder(
  file: Pick<OmniaFileMeta, 'id' | 'folder'>,
  overrides?: Record<string, string>
): string {
  const override = overrides?.[file.id];
  if (override && override.trim()) return override.trim();
  return file.folder || 'General';
}

export function computeFolderCounts(
  files: OmniaFileMeta[],
  folders: string[]
): Record<string, number> {
  const counts: Record<string, number> = {
    All: files.length,
    Starred: files.filter((f) => Boolean(f.favorite) || f.rating >= 5).length,
  };
  for (const folder of folders) {
    counts[folder] = 0;
  }
  for (const f of files) {
    counts[f.folder] = (counts[f.folder] ?? 0) + 1;
  }
  return counts;
}

export interface FileFilterOptions {
  folder: string;
  query: string;
  kind?: OmniaFileKind | 'all';
  sortBy?: OmniaFileSortBy;
  onlyDuplicates?: boolean;
  duplicateKeys?: Set<string>;
}

export function filterAndSortOmniaFiles(
  files: OmniaFileMeta[],
  options: FileFilterOptions
): OmniaFileMeta[] {
  const q = options.query.trim().toLowerCase();
  const kindFilter = options.kind ?? 'all';
  const sortBy = options.sortBy ?? 'newest';

  const filtered = files.filter((f) => {
    const folderOk =
      options.folder === 'All' ||
      (options.folder === 'Starred'
        ? Boolean(f.favorite) || f.rating >= 5
        : f.folder === options.folder);

    const queryOk =
      !q ||
      f.name.toLowerCase().includes(q) ||
      f.folder.toLowerCase().includes(q) ||
      f.tags.some((t) => t.toLowerCase().includes(q)) ||
      (f.notes ? f.notes.toLowerCase().includes(q) : false);

    const kindOk =
      kindFilter === 'all' || classifyOmniaFileKind(f.name, f.mimeType) === kindFilter;

    const dupOk =
      !options.onlyDuplicates ||
      Boolean(options.duplicateKeys?.has(`${f.name.toLowerCase()}_${f.sizeBytes}`));

    return folderOk && queryOk && kindOk && dupOk;
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'size':
        return b.sizeBytes - a.sizeBytes;
      case 'rating':
        if (b.rating !== a.rating) return b.rating - a.rating;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case 'newest':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });
}

export function moveFilesToFolder(
  uploadedFiles: OmniaFileMeta[],
  overrides: Record<string, string>,
  targetIds: string[],
  targetFolder: string
): {
  files: OmniaFileMeta[];
  fileFolderOverrides: Record<string, string>;
} {
  const cleanFolder = targetFolder.trim() || 'General';
  const idSet = new Set(targetIds);
  const uploadedIds = new Set(uploadedFiles.map((f) => f.id));

  const nextFiles = uploadedFiles.map((f) =>
    idSet.has(f.id) ? { ...f, folder: cleanFolder } : f
  );

  const nextOverrides: Record<string, string> = { ...overrides };
  for (const id of targetIds) {
    if (!uploadedIds.has(id)) {
      nextOverrides[id] = cleanFolder;
    } else if (nextOverrides[id]) {
      delete nextOverrides[id];
    }
  }

  return { files: nextFiles, fileFolderOverrides: nextOverrides };
}

export function renameFileFolder(
  folders: string[],
  uploadedFiles: OmniaFileMeta[],
  overrides: Record<string, string>,
  oldName: string,
  newName: string
): {
  fileFolders: string[];
  files: OmniaFileMeta[];
  fileFolderOverrides: Record<string, string>;
} {
  const cleanNew = newName.trim();
  if (!cleanNew || oldName === 'General' || cleanNew === oldName) {
    return { fileFolders: folders, files: uploadedFiles, fileFolderOverrides: overrides };
  }

  const nextFolders = Array.from(
    new Set(folders.map((f) => (f === oldName ? cleanNew : f)))
  );
  const nextFiles = uploadedFiles.map((f) =>
    f.folder === oldName ? { ...f, folder: cleanNew } : f
  );
  const nextOverrides: Record<string, string> = {};
  for (const [id, folder] of Object.entries(overrides)) {
    nextOverrides[id] = folder === oldName ? cleanNew : folder;
  }

  return {
    fileFolders: nextFolders,
    files: nextFiles,
    fileFolderOverrides: nextOverrides,
  };
}

export function removeFileFolder(
  folders: string[],
  uploadedFiles: OmniaFileMeta[],
  overrides: Record<string, string>,
  folderToRemove: string,
  fallbackFolder = 'General'
): {
  fileFolders: string[];
  files: OmniaFileMeta[];
  fileFolderOverrides: Record<string, string>;
} {
  if (folderToRemove === 'General') {
    return { fileFolders: folders, files: uploadedFiles, fileFolderOverrides: overrides };
  }
  const nextFolders = folders.filter((f) => f !== folderToRemove);
  const nextFiles = uploadedFiles.map((f) =>
    f.folder === folderToRemove ? { ...f, folder: fallbackFolder } : f
  );
  const nextOverrides: Record<string, string> = {};
  for (const [id, folder] of Object.entries(overrides)) {
    nextOverrides[id] = folder === folderToRemove ? fallbackFolder : folder;
  }
  return {
    fileFolders: nextFolders,
    files: nextFiles,
    fileFolderOverrides: nextOverrides,
  };
}

export function addTagToFiles(
  uploadedFiles: OmniaFileMeta[],
  targetIds: string[],
  rawTag: string
): OmniaFileMeta[] {
  const tag = rawTag.trim().replace(/^#/, '');
  if (!tag) return uploadedFiles;
  const idSet = new Set(targetIds);
  return uploadedFiles.map((f) =>
    idSet.has(f.id) ? { ...f, tags: Array.from(new Set([...f.tags, tag])) } : f
  );
}

export function bumpFileVersion(
  file: OmniaFileMeta,
  newSizeBytes: number,
  updatedTextContent?: string
): OmniaFileMeta {
  const nextVersion = (file.version || 1) + 1;
  const savedAt = new Date().toISOString();
  return {
    ...file,
    sizeBytes: newSizeBytes,
    version: nextVersion,
    textContent: updatedTextContent !== undefined ? updatedTextContent : file.textContent,
    versionsHistory: [
      { version: nextVersion, savedAt, sizeBytes: newSizeBytes },
      ...(file.versionsHistory ?? []),
    ],
  };
}
