import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSeedWorkspace } from '../data/seedData.ts';
import {
  computeGamificationSummary,
  runUniversalSearch,
  shouldTriggerAutomation,
} from './omniaAutomation.ts';

describe('omniaAutomation', () => {
  it('computes XP, levels, and unlocks badges from real workspace activity', () => {
    const ws = createSeedWorkspace('ws-test', 'Test');
    ws.focusSessions.push({
      id: 'fs-1',
      subject: 'mathematics',
      taskTitle: 'Derivatives',
      mode: 'focus',
      plannedMinutes: 30,
      actualMinutes: 30,
      completed: true,
      interrupted: false,
      startedAt: '2026-12-01T10:00:00Z',
      endedAt: '2026-12-01T10:30:00Z',
      date: '2026-12-01',
    });
    const summary = computeGamificationSummary(ws, 0, 2, 2);
    assert.ok(summary.xp >= 60);
    assert.equal(summary.badges.find((b) => b.id === 'badge-first-focus')?.unlocked, true);
    assert.equal(summary.badges.find((b) => b.id === 'badge-automation-builder')?.unlocked, true);
  });

  it('evaluates automation rule triggers and subject conditions accurately', () => {
    const rule = {
      id: 'r1',
      name: 'Math Wrap',
      description: 'Notify after focus',
      enabled: true,
      requiresApproval: false,
      trigger: 'pomodoro-completed' as const,
      conditionSubject: 'mathematics',
      action: 'create-notification' as const,
      actionPayload: 'Nice session!',
      runCount: 0,
    };
    assert.equal(shouldTriggerAutomation(rule, 'pomodoro-completed', 'mathematics'), true);
    assert.equal(shouldTriggerAutomation(rule, 'pomodoro-completed', 'physics'), false);
    assert.equal(shouldTriggerAutomation({ ...rule, enabled: false }, 'pomodoro-completed', 'mathematics'), false);
  });

  it('supports type-operator universal search across modules', () => {
    const ws = createSeedWorkspace('ws-test', 'Test');
    const hits = runUniversalSearch(ws, 'type:glossary entropy', {
      bookmarks: [],
      glossary: [{ id: 'g1', term: 'Entropy', definition: 'Measure of disorder in thermodynamics' }],
      snippets: [{ id: 's1', title: 'Binary Search', language: 'TypeScript', code: '...' }],
      files: [],
    });
    assert.equal(hits.length, 1);
    assert.equal(hits[0].kind, 'Glossary');
  });
});
