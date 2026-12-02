import test from 'node:test';
import assert from 'node:assert/strict';
import { OmniaFileMeta } from '../types/omnia';
import {
  addTagToFiles,
  bumpFileVersion,
  classifyOmniaFileKind,
  computeFolderCounts,
  filterAndSortOmniaFiles,
  moveFilesToFolder,
  removeFileFolder,
  renameFileFolder,
  resolveFileFolder,
} from './omniaFiles';

function makeFile(overrides: Partial<OmniaFileMeta> = {}): OmniaFileMeta {
  return {
    id: 'f1',
    name: 'lecture-1.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    folder: 'General',
    tags: ['physics'],
    rating: 3,
    colorLabel: '#2563eb',
    version: 1,
    versionsHistory: [{ version: 1, savedAt: '2026-12-01T10:00:00Z', sizeBytes: 1024 }],
    createdAt: '2026-12-01T10:00:00Z',
    source: 'upload',
    ...overrides,
  };
}

test('classifyOmniaFileKind accurately detects pdf, image, text, audio, video, and office docs', () => {
  assert.equal(classifyOmniaFileKind('notes.pdf', 'application/pdf'), 'pdf');
  assert.equal(classifyOmniaFileKind('diagram.PNG', ''), 'image');
  assert.equal(classifyOmniaFileKind('summary.md', ''), 'text');
  assert.equal(classifyOmniaFileKind('audio.mp3', 'audio/mpeg'), 'audio');
  assert.equal(classifyOmniaFileKind('clip.mp4', 'video/mp4'), 'video');
  assert.equal(classifyOmniaFileKind('report.docx', ''), 'document');
  assert.equal(classifyOmniaFileKind('archive.bin', 'application/octet-stream'), 'other');
});

test('moveFilesToFolder moves uploaded files directly and stores folder overrides for note/mistake attachments', () => {
  const uploads = [makeFile({ id: 'u1', folder: 'General' }), makeFile({ id: 'u2', folder: 'Diagrams' })];
  const overrides: Record<string, string> = {};

  const result = moveFilesToFolder(uploads, overrides, ['u1', 'note-att-1'], 'Lecture PDFs');

  assert.equal(result.files.find((f) => f.id === 'u1')?.folder, 'Lecture PDFs');
  assert.equal(result.files.find((f) => f.id === 'u2')?.folder, 'Diagrams');
  assert.equal(result.fileFolderOverrides['note-att-1'], 'Lecture PDFs');
  assert.equal(resolveFileFolder({ id: 'note-att-1', folder: 'Notes Attachments' }, result.fileFolderOverrides), 'Lecture PDFs');
});

test('renameFileFolder and removeFileFolder migrate uploaded files and overrides safely', () => {
  const folders = ['General', 'Physics'];
  const uploads = [makeFile({ id: 'u1', folder: 'Physics' })];
  const overrides = { 'att-1': 'Physics' };

  const renamed = renameFileFolder(folders, uploads, overrides, 'Physics', 'Quantum');
  assert.deepEqual(renamed.fileFolders, ['General', 'Quantum']);
  assert.equal(renamed.files[0].folder, 'Quantum');
  assert.equal(renamed.fileFolderOverrides['att-1'], 'Quantum');

  const removed = removeFileFolder(renamed.fileFolders, renamed.files, renamed.fileFolderOverrides, 'Quantum');
  assert.deepEqual(removed.fileFolders, ['General']);
  assert.equal(removed.files[0].folder, 'General');
  assert.equal(removed.fileFolderOverrides['att-1'], 'General');
});

test('filterAndSortOmniaFiles filters by folder, kind, search, and sorts by size or rating', () => {
  const list = [
    makeFile({ id: 'a', name: 'beta.txt', mimeType: 'text/plain', sizeBytes: 200, folder: 'General', rating: 5, favorite: true }),
    makeFile({ id: 'b', name: 'alpha.pdf', mimeType: 'application/pdf', sizeBytes: 5000, folder: 'Lecture PDFs', rating: 2 }),
    makeFile({ id: 'c', name: 'gamma.png', mimeType: 'image/png', sizeBytes: 1200, folder: 'Lecture PDFs', rating: 4 }),
  ];

  const pdfOnly = filterAndSortOmniaFiles(list, { folder: 'Lecture PDFs', query: '', kind: 'pdf', sortBy: 'name' });
  assert.equal(pdfOnly.length, 1);
  assert.equal(pdfOnly[0].id, 'b');

  const starred = filterAndSortOmniaFiles(list, { folder: 'Starred', query: '', sortBy: 'size' });
  assert.equal(starred.length, 1);
  assert.equal(starred[0].id, 'a');

  const counts = computeFolderCounts(list, ['General', 'Lecture PDFs']);
  assert.equal(counts.All, 3);
  assert.equal(counts.Starred, 1);
  assert.equal(counts['Lecture PDFs'], 2);
});

test('addTagToFiles and bumpFileVersion update metadata without losing history', () => {
  const file = makeFile({ id: 'u1', tags: ['physics'], version: 1 });
  const tagged = addTagToFiles([file], ['u1'], '#midterm');
  assert.deepEqual(tagged[0].tags, ['physics', 'midterm']);

  const v2 = bumpFileVersion(tagged[0], 2048, 'Updated notes');
  assert.equal(v2.version, 2);
  assert.equal(v2.versionsHistory.length, 2);
  assert.equal(v2.textContent, 'Updated notes');
});
