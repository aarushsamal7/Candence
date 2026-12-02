import React, { useEffect, useMemo, useState } from 'react';
import {
  AppWindow,
  Download,
  Globe,
  Lock,
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BlockedAppItem, BlockedSiteItem, BlockerWindow } from '../types';
import {
  checkTargetBlocked,
  generateExtensionRulesJSON,
  generateHostsBlocklist,
  isShieldActive,
  parseBulkDomains,
} from '../utils/blockerHelper';

const SITE_PRESET_PACKS: Array<{ label: string; domains: Array<{ domain: string; category: BlockedSiteItem['category'] }> }> = [
  {
    label: 'Social Media Pack',
    domains: [
      { domain: 'instagram.com', category: 'Social' },
      { domain: 'tiktok.com', category: 'Social' },
      { domain: 'x.com', category: 'Social' },
      { domain: 'reddit.com', category: 'Social' },
    ],
  },
  {
    label: 'Video & Streaming Pack',
    domains: [
      { domain: 'youtube.com', category: 'Video' },
      { domain: 'twitch.tv', category: 'Video' },
      { domain: 'netflix.com', category: 'Video' },
    ],
  },
];

const APP_PRESETS: Array<{ name: string; platform: BlockedAppItem['platform'] }> = [
  { name: 'Discord', platform: 'Desktop' },
  { name: 'Steam', platform: 'Desktop' },
  { name: 'Instagram', platform: 'Mobile' },
  { name: 'TikTok', platform: 'Mobile' },
];

export const BlockerView: React.FC = () => {
  const {
    activeWorkspace,
    pomodoro,
    addBlockedSite,
    toggleBlockedSite,
    deleteBlockedSite,
    addBlockedApp,
    toggleBlockedApp,
    deleteBlockedApp,
    updateBlockerSettings,
  } = useApp();

  const [siteInput, setSiteInput] = useState('');
  const [siteCat, setSiteCat] = useState<BlockedSiteItem['category']>('Social');
  const [appInput, setAppInput] = useState('');
  const [appPlatform, setAppPlatform] = useState<BlockedAppItem['platform']>('Desktop');
  const [winLabel, setWinLabel] = useState('Morning Deep Work');
  const [winStart, setWinStart] = useState('08:30');
  const [winEnd, setWinEnd] = useState('12:00');
  const [testTarget, setTestTarget] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lockMinutes, setLockMinutes] = useState(25);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nowDate = new Date(nowMs);
  const nowHHMM = `${String(nowDate.getHours()).padStart(2, '0')}:${String(nowDate.getMinutes()).padStart(2, '0')}`;

  const shieldActive = useMemo(
    () =>
      isShieldActive({
        strictLockUntil: activeWorkspace.blockerSettings.strictLockUntil,
        nowMs,
        linkToPomodoro: activeWorkspace.blockerSettings.linkToPomodoro,
        pomodoroFocusRunning: pomodoro.running && pomodoro.mode === 'focus',
        windows: activeWorkspace.blockerSettings.windows,
        nowHHMM,
      }),
    [activeWorkspace.blockerSettings, nowMs, pomodoro.running, pomodoro.mode, nowHHMM]
  );

  const lockRemainingSec = activeWorkspace.blockerSettings.strictLockUntil
    ? Math.max(0, Math.ceil((activeWorkspace.blockerSettings.strictLockUntil - nowMs) / 1000))
    : 0;

  const testResult = useMemo(
    () =>
      checkTargetBlocked(
        testTarget,
        activeWorkspace.blockedSites,
        activeWorkspace.blockedApps,
        shieldActive
      ),
    [testTarget, activeWorkspace.blockedSites, activeWorkspace.blockedApps, shieldActive]
  );

  const handleAddSites = (e: React.FormEvent) => {
    e.preventDefault();
    const domains = parseBulkDomains(siteInput);
    domains.forEach((d, idx) => {
      addBlockedSite({
        id: `bs-${Date.now()}-${idx}`,
        domain: d,
        category: siteCat,
        enabled: true,
        addedAt: new Date().toISOString(),
      });
    });
    if (domains.length > 0) setSiteInput('');
  };

  const handleAddApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appInput.trim()) return;
    addBlockedApp({
      id: `ba-${Date.now()}`,
      name: appInput.trim(),
      platform: appPlatform,
      enabled: true,
      addedAt: new Date().toISOString(),
    });
    setAppInput('');
  };

  const handleAddWindow = (e: React.FormEvent) => {
    e.preventDefault();
    const w: BlockerWindow = {
      id: `bw-${Date.now()}`,
      label: winLabel.trim() || 'Focus Window',
      startTime: winStart,
      endTime: winEnd,
      enabled: true,
    };
    updateBlockerSettings({
      windows: [...activeWorkspace.blockerSettings.windows, w],
    });
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Focus Shield Status & Strict Lock Banner */}
      <section className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              shieldActive
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)]'
            }`}
          >
            {shieldActive ? <ShieldCheck className="w-6 h-6" /> : <Shield className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="font-display text-base font-semibold">
              Website &amp; App Blocker · {shieldActive ? 'Focus Shield Active' : 'Standby'}
            </h2>
            <p className="text-xs text-[var(--cadence-text-muted)]">
              {lockRemainingSec > 0
                ? `Strict Focus Lock active (${Math.floor(lockRemainingSec / 60)}m ${String(lockRemainingSec % 60).padStart(2, '0')}s left)`
                : activeWorkspace.blockerSettings.linkToPomodoro && pomodoro.running && pomodoro.mode === 'focus'
                  ? 'Synced automatically with your active Pomodoro focus session'
                  : 'Configure blocked websites, desktop/mobile apps, and focus schedules.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="number"
            min={5}
            max={180}
            value={lockMinutes}
            onChange={(e) => setLockMinutes(Math.max(5, Number(e.target.value)))}
            aria-label="Strict lock duration minutes"
            className="w-16 px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
          />
          <button
            type="button"
            onClick={() =>
              updateBlockerSettings({
                strictLockUntil: Date.now() + lockMinutes * 60000,
              })
            }
            className="px-3.5 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium inline-flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" /> Start {lockMinutes}m Focus Lock
          </button>
          {lockRemainingSec > 0 && (
            <button
              type="button"
              onClick={() => updateBlockerSettings({ strictLockUntil: null })}
              className="px-3 py-2 rounded-lg border border-[var(--cadence-border)]"
            >
              End Lock
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Website Blocker */}
        <section className="glass-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold flex items-center gap-2">
              <Globe className="w-4 h-4" /> Website Blocklist ({activeWorkspace.blockedSites.length})
            </h3>
          </div>

          <form onSubmit={handleAddSites} className="flex flex-wrap gap-2 text-xs">
            <input
              type="text"
              value={siteInput}
              onChange={(e) => setSiteInput(e.target.value)}
              placeholder="Add domain(s), e.g. youtube.com, reddit.com"
              className="flex-1 min-w-[180px] px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <select
              aria-label="Website category"
              value={siteCat}
              onChange={(e) => setSiteCat(e.target.value as BlockedSiteItem['category'])}
              className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="Social">Social</option>
              <option value="Video">Video</option>
              <option value="Gaming">Gaming</option>
              <option value="News">News</option>
              <option value="Shopping">Shopping</option>
              <option value="Other">Other</option>
            </select>
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Block
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {SITE_PRESET_PACKS.map((pack) => (
              <button
                key={pack.label}
                type="button"
                onClick={() =>
                  pack.domains.forEach((d, idx) =>
                    addBlockedSite({
                      id: `bs-pack-${Date.now()}-${idx}`,
                      domain: d.domain,
                      category: d.category,
                      enabled: true,
                      addedAt: new Date().toISOString(),
                    })
                  )
                }
                className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] text-[11px]"
              >
                + {pack.label}
              </button>
            ))}
          </div>

          {activeWorkspace.blockedSites.length === 0 ? (
            <p className="text-xs text-[var(--cadence-text-muted)] py-6 text-center">
              No blocked websites yet. Add domains above or apply a preset distraction pack.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--cadence-border)] text-xs max-h-72 overflow-y-auto">
              {activeWorkspace.blockedSites.map((s) => (
                <li key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2.5 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={s.enabled}
                      onChange={() => toggleBlockedSite(s.id)}
                    />
                    <span className={`font-mono-tabular truncate ${s.enabled ? '' : 'opacity-50 line-through'}`}>
                      {s.domain}
                    </span>
                    <span className="text-[11px] text-[var(--cadence-text-muted)]">· {s.category}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => deleteBlockedSite(s.id)}
                    aria-label={`Remove ${s.domain}`}
                    className="p-1 text-red-500 hover:bg-red-500/10 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* App Blocker */}
        <section className="glass-panel p-5 space-y-4">
          <h3 className="font-display text-sm font-semibold flex items-center gap-2">
            <AppWindow className="w-4 h-4" /> App Blocklist ({activeWorkspace.blockedApps.length})
          </h3>

          <form onSubmit={handleAddApp} className="flex flex-wrap gap-2 text-xs">
            <input
              type="text"
              value={appInput}
              onChange={(e) => setAppInput(e.target.value)}
              placeholder="App name (e.g. Discord, Steam, Messages)"
              className="flex-1 min-w-[160px] px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <select
              aria-label="App platform"
              value={appPlatform}
              onChange={(e) => setAppPlatform(e.target.value as BlockedAppItem['platform'])}
              className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="Desktop">Desktop</option>
              <option value="Mobile">Mobile</option>
              <option value="All Devices">All Devices</option>
            </select>
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Block App
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {APP_PRESETS.map((ap) => (
              <button
                key={ap.name}
                type="button"
                onClick={() =>
                  addBlockedApp({
                    id: `ba-${Date.now()}-${ap.name}`,
                    name: ap.name,
                    platform: ap.platform,
                    enabled: true,
                    addedAt: new Date().toISOString(),
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] text-[11px]"
              >
                + {ap.name} ({ap.platform})
              </button>
            ))}
          </div>

          {activeWorkspace.blockedApps.length === 0 ? (
            <p className="text-xs text-[var(--cadence-text-muted)] py-6 text-center">
              No apps added yet. Track distracting desktop or mobile apps to block during study windows.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--cadence-border)] text-xs max-h-72 overflow-y-auto">
              {activeWorkspace.blockedApps.map((a) => (
                <li key={a.id} className="py-2.5 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2.5 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={a.enabled}
                      onChange={() => toggleBlockedApp(a.id)}
                    />
                    <span className={`font-medium truncate ${a.enabled ? '' : 'opacity-50 line-through'}`}>
                      {a.name}
                    </span>
                    <span className="text-[11px] text-[var(--cadence-text-muted)]">· {a.platform}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => deleteBlockedApp(a.id)}
                    aria-label={`Remove ${a.name}`}
                    className="p-1 text-red-500 hover:bg-red-500/10 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Automation Windows + Shield Check + System Enforcement Export */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 glass-panel p-5 space-y-3 text-xs">
          <h3 className="font-display text-sm font-semibold">Auto-Block Rules &amp; Scheduled Windows</h3>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={activeWorkspace.blockerSettings.linkToPomodoro}
              onChange={(e) => updateBlockerSettings({ linkToPomodoro: e.target.checked })}
            />
            Automatically enable Focus Shield while Pomodoro Focus timer is running
          </label>

          <form onSubmit={handleAddWindow} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
            <input
              type="text"
              value={winLabel}
              onChange={(e) => setWinLabel(e.target.value)}
              placeholder="Schedule label"
              className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <input
              type="time"
              value={winStart}
              onChange={(e) => setWinStart(e.target.value)}
              className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
            />
            <input
              type="time"
              value={winEnd}
              onChange={(e) => setWinEnd(e.target.value)}
              className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
            />
            <button
              type="submit"
              className="sm:col-span-4 py-1.5 rounded-lg border border-[var(--cadence-border)] font-medium hover:bg-[var(--cadence-surface-muted)]"
            >
              + Add Daily Block Window
            </button>
          </form>

          {activeWorkspace.blockerSettings.windows.length > 0 && (
            <ul className="space-y-1.5 pt-1">
              {activeWorkspace.blockerSettings.windows.map((w) => (
                <li
                  key={w.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-[var(--cadence-surface-muted)]/50 border border-[var(--cadence-border)]"
                >
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={w.enabled}
                      onChange={() =>
                        updateBlockerSettings({
                          windows: activeWorkspace.blockerSettings.windows.map((x) =>
                            x.id === w.id ? { ...x, enabled: !x.enabled } : x
                          ),
                        })
                      }
                    />
                    <span className="font-medium">{w.label}</span>
                    <span className="font-mono-tabular text-[var(--cadence-text-muted)]">
                      {w.startTime}–{w.endTime}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateBlockerSettings({
                        windows: activeWorkspace.blockerSettings.windows.filter((x) => x.id !== w.id),
                      })
                    }
                    className="text-red-500 p-1"
                    aria-label={`Remove window ${w.label}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-6 glass-panel p-5 space-y-4 text-xs">
          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold">Live Shield Check &amp; System Enforcement Export</h3>
            <p className="text-[var(--cadence-text-muted)] leading-relaxed">
              Web apps cannot intercept external OS processes or other browser tabs directly inside the browser sandbox. Export your active blocklist as browser extension rules or an OS hosts file for system-wide blocking.
            </p>
          </div>

          <div className="space-y-2">
            <input
              type="text"
              value={testTarget}
              onChange={(e) => setTestTarget(e.target.value)}
              placeholder="Test URL or app name against active shield..."
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            {testTarget.trim() && (
              <div
                className={`p-2.5 rounded-lg border flex items-center gap-2 ${
                  testResult.blocked
                    ? 'border-red-500/40 bg-red-500/10 text-red-500'
                    : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/50'
                }`}
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  {testResult.blocked
                    ? `Blocked by Focus Shield (${testResult.kind}: ${testResult.matchName})`
                    : shieldActive
                      ? 'Allowed — not on active blocklist.'
                      : 'Allowed — Focus Shield is currently on standby.'}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  generateExtensionRulesJSON(activeWorkspace.blockedSites),
                  'cadence-blocker-rules.json',
                  'application/json'
                )
              }
              className="px-3.5 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export Chrome Extension Rules (.json)
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  generateHostsBlocklist(activeWorkspace.blockedSites),
                  'cadence-hosts-blocklist.txt',
                  'text/plain'
                )
              }
              className="px-3.5 py-2 rounded-lg border border-[var(--cadence-border)] font-medium inline-flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
            >
              <Download className="w-3.5 h-3.5" /> Export OS Hosts Blocklist (.txt)
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
