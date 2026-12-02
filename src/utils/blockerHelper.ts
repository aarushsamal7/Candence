import { BlockedAppItem, BlockedSiteItem, BlockerWindow } from '../types';

export function normalizeDomain(raw: string): string {
  let d = raw.trim().toLowerCase();
  if (!d) return '';
  d = d.replace(/^https?:\/\//, '');
  d = d.replace(/^www\./, '');
  const slashIdx = d.indexOf('/');
  if (slashIdx !== -1) d = d.slice(0, slashIdx);
  const portIdx = d.indexOf(':');
  if (portIdx !== -1) d = d.slice(0, portIdx);
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return '';
  return d;
}

export function parseBulkDomains(raw: string): string[] {
  const parts = raw.split(/[\s,;]+/);
  const seen = new Set<string>();
  for (const p of parts) {
    const norm = normalizeDomain(p);
    if (norm) seen.add(norm);
  }
  return Array.from(seen);
}

export function isWithinBlockerWindow(windows: BlockerWindow[], nowHHMM: string): boolean {
  for (const w of windows) {
    if (!w.enabled) continue;
    if (w.startTime <= w.endTime) {
      if (nowHHMM >= w.startTime && nowHHMM <= w.endTime) return true;
    } else {
      // Overnight schedule e.g. 22:00 to 06:00
      if (nowHHMM >= w.startTime || nowHHMM <= w.endTime) return true;
    }
  }
  return false;
}

export function isShieldActive(opts: {
  strictLockUntil: number | null;
  nowMs: number;
  linkToPomodoro: boolean;
  pomodoroFocusRunning: boolean;
  windows: BlockerWindow[];
  nowHHMM: string;
}): boolean {
  if (opts.strictLockUntil && opts.strictLockUntil > opts.nowMs) return true;
  if (opts.linkToPomodoro && opts.pomodoroFocusRunning) return true;
  if (isWithinBlockerWindow(opts.windows, opts.nowHHMM)) return true;
  return false;
}

export function generateHostsBlocklist(sites: BlockedSiteItem[]): string {
  const active = sites.filter((s) => s.enabled);
  if (active.length === 0) return '# No active blocked domains configured.\n';
  const lines = ['# Cadence Focus Shield - OS Hosts Blocklist'];
  for (const s of active) {
    lines.push(`127.0.0.1 ${s.domain}`);
    lines.push(`127.0.0.1 www.${s.domain}`);
  }
  return lines.join('\n') + '\n';
}

export function generateExtensionRulesJSON(sites: BlockedSiteItem[]): string {
  const active = sites.filter((s) => s.enabled);
  const rules = active.map((s, idx) => ({
    id: idx + 1,
    priority: 1,
    action: { type: 'block' },
    condition: {
      urlFilter: `||${s.domain}`,
      resourceTypes: ['main_frame', 'sub_frame'],
    },
  }));
  return JSON.stringify(rules, null, 2);
}

export function checkTargetBlocked(
  query: string,
  sites: BlockedSiteItem[],
  apps: BlockedAppItem[],
  shieldActive: boolean
): { blocked: boolean; matchName: string | null; kind: 'website' | 'app' | null } {
  if (!shieldActive) return { blocked: false, matchName: null, kind: null };
  const clean = query.trim().toLowerCase();
  if (!clean) return { blocked: false, matchName: null, kind: null };

  const domainQuery = normalizeDomain(clean) || clean;
  for (const s of sites) {
    if (!s.enabled) continue;
    if (domainQuery === s.domain || domainQuery.endsWith(`.${s.domain}`)) {
      return { blocked: true, matchName: s.domain, kind: 'website' };
    }
  }

  for (const a of apps) {
    if (!a.enabled) continue;
    if (clean === a.name.toLowerCase() || clean.includes(a.name.toLowerCase())) {
      return { blocked: true, matchName: a.name, kind: 'app' };
    }
  }

  return { blocked: false, matchName: null, kind: null };
}
