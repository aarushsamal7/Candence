import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkTargetBlocked,
  generateExtensionRulesJSON,
  generateHostsBlocklist,
  isShieldActive,
  normalizeDomain,
  parseBulkDomains,
} from './blockerHelper.ts';
import { BlockedAppItem, BlockedSiteItem } from '../types';

const sites: BlockedSiteItem[] = [
  { id: 's1', domain: 'youtube.com', category: 'Video', enabled: true, addedAt: '2026-11-30T00:00:00Z' },
  { id: 's2', domain: 'reddit.com', category: 'Social', enabled: false, addedAt: '2026-11-30T00:00:00Z' },
];

const apps: BlockedAppItem[] = [
  { id: 'a1', name: 'Discord', platform: 'Desktop', enabled: true, addedAt: '2026-11-30T00:00:00Z' },
];

describe('blockerHelper', () => {
  it('normalizes URLs and domains properly', () => {
    assert.equal(normalizeDomain('https://www.YouTube.com/watch?v=123'), 'youtube.com');
    assert.equal(normalizeDomain('news.ycombinator.com:8080/item'), 'news.ycombinator.com');
    assert.equal(normalizeDomain('invalid-domain'), '');
  });

  it('parses bulk domain strings and deduplicates', () => {
    const parsed = parseBulkDomains('https://www.reddit.com, youtube.com\nreddit.com');
    assert.deepEqual(parsed, ['reddit.com', 'youtube.com']);
  });

  it('determines shield status from lock, pomodoro, and time windows', () => {
    assert.equal(
      isShieldActive({
        strictLockUntil: Date.now() + 60000,
        nowMs: Date.now(),
        linkToPomodoro: false,
        pomodoroFocusRunning: false,
        windows: [],
        nowHHMM: '10:00',
      }),
      true
    );
    assert.equal(
      isShieldActive({
        strictLockUntil: null,
        nowMs: Date.now(),
        linkToPomodoro: true,
        pomodoroFocusRunning: true,
        windows: [],
        nowHHMM: '10:00',
      }),
      true
    );
    assert.equal(
      isShieldActive({
        strictLockUntil: null,
        nowMs: Date.now(),
        linkToPomodoro: false,
        pomodoroFocusRunning: false,
        windows: [{ id: 'w1', label: 'Morning', startTime: '08:00', endTime: '11:00', enabled: true }],
        nowHHMM: '09:30',
      }),
      true
    );
  });

  it('checks blocked sites and apps only when shield is active', () => {
    assert.equal(checkTargetBlocked('https://m.youtube.com/feed', sites, apps, true).blocked, true);
    assert.equal(checkTargetBlocked('https://m.youtube.com/feed', sites, apps, false).blocked, false);
    assert.equal(checkTargetBlocked('discord', sites, apps, true).kind, 'app');
    assert.equal(checkTargetBlocked('reddit.com', sites, apps, true).blocked, false);
  });

  it('exports hosts file and declarativeNetRequest JSON rules', () => {
    const hosts = generateHostsBlocklist(sites);
    assert.ok(hosts.includes('127.0.0.1 youtube.com'));
    assert.ok(!hosts.includes('reddit.com'));

    const rules = JSON.parse(generateExtensionRulesJSON(sites));
    assert.equal(rules.length, 1);
    assert.equal(rules[0].condition.urlFilter, '||youtube.com');
  });
});
