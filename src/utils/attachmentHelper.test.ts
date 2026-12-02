import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAttachmentFile,
  countAttachmentAnnotations,
  createBlankSketchAttachment,
  formatFileSize,
  isAnnotatableAttachment,
  mergeImportedTextIntoNote,
} from './attachmentHelper';

test('classifyAttachmentFile detects PDF, images, and notes files accurately', () => {
  assert.equal(classifyAttachmentFile('Calculus_Mock_2.pdf', 'application/pdf'), 'pdf');
  assert.equal(classifyAttachmentFile('diagram.PDF', ''), 'pdf');
  assert.equal(classifyAttachmentFile('whiteboard.jpg', 'image/jpeg'), 'image');
  assert.equal(classifyAttachmentFile('formula_card.webp', ''), 'image');
  assert.equal(classifyAttachmentFile('lecture_04.md', 'text/markdown'), 'notes-file');
  assert.equal(classifyAttachmentFile('summary.txt', 'text/plain'), 'notes-file');
});

test('formatFileSize renders readable byte, KB, and MB units', () => {
  assert.equal(formatFileSize(0), '0 B');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(1572864), '1.50 MB');
});

test('countAttachmentAnnotations counts strokes, text pins, and margin notes', () => {
  const sketch = createBlankSketchAttachment('Derivatives');
  assert.equal(sketch.kind, 'sketch');
  assert.equal(isAnnotatableAttachment(sketch.kind), true);
  assert.equal(countAttachmentAnnotations(sketch), 0);

  const annotated = {
    ...sketch,
    strokes: [
      {
        id: 's1',
        tool: 'pen' as const,
        color: '#2563eb',
        width: 3,
        points: [
          { x: 0.1, y: 0.1 },
          { x: 0.3, y: 0.2 },
        ],
      },
    ],
    textPins: [{ id: 'p1', x: 0.5, y: 0.5, text: 'Check sign', color: '#dc2626' }],
    marginNotes: 'Remember chain rule',
  };
  assert.equal(countAttachmentAnnotations(annotated), 3);
});

test('mergeImportedTextIntoNote appends imported notes cleanly with a section heading', () => {
  const mergedEmpty = mergeImportedTextIntoNote('', 'formulas.md', 'E = mc^2');
  assert.equal(mergedEmpty, '## Imported from formulas.md\n\nE = mc^2');

  const mergedExisting = mergeImportedTextIntoNote('# Existing', 'ch1.txt', 'Key point');
  assert.equal(mergedExisting, '# Existing\n\n## Imported from ch1.txt\n\nKey point');
});
