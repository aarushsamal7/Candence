import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeTextStats,
  computeLineDiff,
  findConceptPath,
  formatTextTransform,
  generateCitation,
  queryDatabaseRows,
} from './omniaKnowledge.ts';

describe('omniaKnowledge', () => {
  it('computes accurate LCS line diffs', () => {
    const diff = computeLineDiff('alpha\nbeta\ngamma', 'alpha\nbeta-edited\ngamma\ndelta');
    assert.equal(diff.filter((d) => d.type === 'same').length, 2);
    assert.equal(diff.filter((d) => d.type === 'removed').length, 1);
    assert.equal(diff.filter((d) => d.type === 'added').length, 2);
  });

  it('analyzes text statistics, grammar hints, and transforms', () => {
    const stats = analyzeTextStats('The quick quick brown fox jumps over the lazy dog.');
    assert.equal(stats.words, 10);
    assert.ok(stats.hints.some((h) => h.includes('Repeated consecutive word')));
    assert.equal(formatTextTransform('b\na\nb', 'dedupe-lines'), 'b\na');
    assert.equal(formatTextTransform('Hello World 2026!', 'slug'), 'hello-world-2026');
  });

  it('formats citations across styles and finds shortest concept graph paths', () => {
    const apa = generateCitation(
      { authors: 'Ada Lovelace', title: 'Notes on the Engine', year: '1843', publisherOrJournal: 'Scientific Memoirs' },
      'APA'
    );
    assert.equal(apa, 'Ada Lovelace (1843). Notes on the Engine. Scientific Memoirs.');

    const path = findConceptPath(
      [
        { from: 'calc', to: 'deriv' },
        { from: 'deriv', to: 'opt' },
        { from: 'opt', to: 'ml' },
      ],
      'calc',
      'ml'
    );
    assert.deepEqual(path, ['calc', 'deriv', 'opt', 'ml']);
  });

  it('filters and sorts custom database rows cleanly', () => {
    const rows = [
      { id: '1', cells: { title: 'Physics Lab', status: 'Done', score: 92 } },
      { id: '2', cells: { title: 'Algebra Proof', status: 'Open', score: 78 } },
      { id: '3', cells: { title: 'Chemistry Titration', status: 'Done', score: 88 } },
    ];
    const res = queryDatabaseRows(rows, '', 'status', 'Done', 'score', 'desc');
    assert.deepEqual(res.map((r) => r.id), ['1', '3']);
  });
});
