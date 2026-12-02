import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRevisionEventFromMistake,
  computeMistakeStats,
  filterMistakes,
} from './mistakeHelper.ts';
import { MistakeEntry } from '../types';

const sampleMistakes: MistakeEntry[] = [
  {
    id: 'm1',
    title: 'Stokes Theorem sign reversal',
    subject: 'mathematics',
    chapter: 'Vector Calculus',
    source: 'Mock Paper 1',
    errorType: 'Formula / Sign Error',
    whatWentWrong: 'Used inward normal instead of outward right-hand rule.',
    correctTakeaway: 'Verify boundary curl orientation before integrating.',
    status: 'needs-review',
    revisionCount: 0,
    createdAt: '2026-11-28T10:00:00Z',
    updatedAt: '2026-11-28T10:00:00Z',
  },
  {
    id: 'm2',
    title: 'SN1 vs SN2 solvent polarity trap',
    subject: 'chemistry',
    chapter: 'Reaction Mechanisms',
    source: 'Homework Set 4',
    errorType: 'Conceptual Gap',
    whatWentWrong: 'Confused polar protic vs aprotic nucleophile acceleration.',
    correctTakeaway: 'Polar aprotic boosts SN2; polar protic stabilizes SN1 carbocation.',
    status: 'mastered',
    revisionCount: 3,
    createdAt: '2026-11-27T10:00:00Z',
    updatedAt: '2026-11-29T10:00:00Z',
  },
];

describe('mistakeHelper', () => {
  it('filters mistakes by subject, status, and search text', () => {
    assert.equal(filterMistakes(sampleMistakes, { subject: 'mathematics' }).length, 1);
    assert.equal(filterMistakes(sampleMistakes, { status: 'mastered' }).length, 1);
    assert.equal(filterMistakes(sampleMistakes, { query: 'aprotic' }).length, 1);
    assert.equal(filterMistakes(sampleMistakes, { query: 'nonexistent' }).length, 0);
  });

  it('computes real stats and identifies weakest open subject', () => {
    const stats = computeMistakeStats(sampleMistakes);
    assert.equal(stats.total, 2);
    assert.equal(stats.needsReview, 1);
    assert.equal(stats.mastered, 1);
    assert.equal(stats.weakestSubject, 'mathematics');

    const emptyStats = computeMistakeStats([]);
    assert.equal(emptyStats.total, 0);
    assert.equal(emptyStats.weakestSubject, null);
  });

  it('builds a calendar revision event prefilled from a mistake', () => {
    const ev = buildRevisionEventFromMistake(sampleMistakes[0], '2026-12-01');
    assert.equal(ev.category, 'mathematics');
    assert.equal(ev.date, '2026-12-01');
    assert.equal(ev.priority, 'high');
    assert.ok(ev.title?.includes('Stokes Theorem'));
  });
});
