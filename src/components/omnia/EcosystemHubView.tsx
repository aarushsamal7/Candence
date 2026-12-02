import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Code,
  Download,
  ExternalLink,
  FlaskConical,
  Gift,
  Heart,
  Link2,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  Upload,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useOmnia } from '../../context/OmniaContext';
import { useUniverse } from '../../context/OmniaUniverseContext';
import { DAILY_CURIOSITIES, OMNIA_CHANGELOG, OMNIA_INTEGRATIONS } from '../../data/omniaData';
import { OmniaHubFlags } from '../../types/omnia';
import { UniverseNavSection } from '../../types/omniaUniverse';

export const ProfileRewardsView: React.FC = () => {
  const { activeWorkspace } = useApp();
  const { user } = useAuth();
  const { omnia, setOmniaState, gamification, availableXp, redeemReward, logActivity } = useOmnia();
  const [rewardTitle, setRewardTitle] = useState('');
  const [rewardCost, setRewardCost] = useState(200);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const p = omnia.profile;

  const exportProfileCard = () => {
    const data = JSON.stringify({ profile: p, gamification }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'omnia-profile-card.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Digital Identity Header */}
      <div className="glass-panel overflow-hidden">
        <div className="h-24 w-full" style={{ background: p.coverGradient }} />
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] flex items-center justify-center font-display text-xl font-bold shadow-md">
              {(p.displayName || 'S')[0].toUpperCase()}
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">{p.displayName}</h2>
              <div className="text-xs text-[var(--cadence-text-muted)]">
                {p.handle} · {p.role} · {user ? `Synced (${user.email})` : 'Local Session'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={omnia.gamificationPrivateMode}
                onChange={(e) => setOmniaState((s) => ({ ...s, gamificationPrivateMode: e.target.checked }))}
                className="accent-[var(--cadence-accent)]"
              />
              <span>Hide XP Metrics</span>
            </label>
            <button
              type="button"
              onClick={exportProfileCard}
              className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Card</span>
            </button>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2 rounded-xl bg-[var(--cadence-accent-soft)] text-xs font-medium">{statusMsg}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Profile Editor & Security Overview */}
        <div className="glass-panel p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <User className="w-4 h-4 text-[var(--cadence-accent)]" />
            <span>Identity &amp; Security Overview</span>
          </h3>
          <input
            value={p.displayName}
            onChange={(e) => setOmniaState((s) => ({ ...s, profile: { ...s.profile, displayName: e.target.value } }))}
            placeholder="Display name"
            className="w-full px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <input
            value={p.role}
            onChange={(e) => setOmniaState((s) => ({ ...s, profile: { ...s.profile, role: e.target.value } }))}
            placeholder="Role / Academic Track"
            className="w-full px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <textarea
            rows={3}
            value={p.bio}
            onChange={(e) => setOmniaState((s) => ({ ...s, profile: { ...s.profile, bio: e.target.value } }))}
            className="w-full p-2.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] space-y-1.5">
            <div className="font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Active Session &amp; Storage</span>
            </div>
            <div className="text-[var(--cadence-text-muted)]">
              Auth: {user ? 'Google / Firebase Verified' : 'Local-Only Browser Storage'}
            </div>
            <div className="text-[var(--cadence-text-muted)]">
              Privacy Mode: <strong className="capitalize">{p.privacyMode}</strong>
            </div>
            <div className="text-[var(--cadence-text-muted)]">
              Platform: {typeof navigator !== 'undefined' ? navigator.platform || 'Web Browser' : 'Web'}
            </div>
          </div>
        </div>

        {/* XP, Rank & Badges */}
        <div className="glass-panel p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[var(--cadence-accent)]" />
              <span>Progress &amp; Mastery Ranks</span>
            </h3>
            {!omnia.gamificationPrivateMode && (
              <span className="font-mono-tabular font-bold text-[var(--cadence-accent)]">
                Lvl {gamification.level} · {gamification.rankTitle}
              </span>
            )}
          </div>

          {!omnia.gamificationPrivateMode ? (
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono-tabular">
                <span>Total XP: {gamification.xp}</span>
                <span>Spendable: {availableXp} XP</span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--cadence-surface-muted)] overflow-hidden">
                <div
                  className="h-full bg-[var(--cadence-accent)] transition-all"
                  style={{ width: `${gamification.levelProgressPct}%` }}
                />
              </div>
              <div className="text-[11px] text-[var(--cadence-text-muted)] font-mono-tabular">
                {gamification.studyMinutesTotal} focus min · {gamification.completedTasksCount} tasks closed · {gamification.masteredMistakesCount} mistakes mastered
              </div>
            </div>
          ) : (
            <p className="text-[var(--cadence-text-muted)]">Private study mode active — XP counters are hidden.</p>
          )}

          <div className="space-y-2 pt-2 border-t border-[var(--cadence-border)]">
            <h4 className="font-semibold flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
              <span>Achievement Badges</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {gamification.badges.map((b) => (
                <div
                  key={b.id}
                  className={`p-2.5 rounded-xl border ${
                    b.unlocked
                      ? 'border-[var(--cadence-accent)]/40 bg-[var(--cadence-accent-soft)]'
                      : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)] opacity-70'
                  }`}
                >
                  <div className="font-semibold">{b.title}</div>
                  <div className="text-[11px] text-[var(--cadence-text-muted)] mt-0.5">{b.progressText}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Custom Rewards Shop */}
        <div className="glass-panel p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Gift className="w-4 h-4 text-[var(--cadence-accent)]" />
            <span>Personal Rewards Shop</span>
          </h3>
          <div className="flex gap-1.5">
            <input
              value={rewardTitle}
              onChange={(e) => setRewardTitle(e.target.value)}
              placeholder="Custom reward..."
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <input
              type="number"
              value={rewardCost}
              onChange={(e) => setRewardCost(Number(e.target.value))}
              className="w-16 px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
            />
            <button
              type="button"
              onClick={() => {
                if (!rewardTitle.trim()) return;
                setOmniaState((s) => ({
                  ...s,
                  rewards: [
                    ...s.rewards,
                    { id: `rw-${Date.now()}`, title: rewardTitle.trim(), costXp: Math.max(25, rewardCost), redeemedCount: 0, category: 'Personal' },
                  ],
                }));
                setRewardTitle('');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]"
            >
              Add
            </button>
          </div>

          <div className="space-y-2">
            {omnia.rewards.map((rw) => (
              <div
                key={rw.id}
                className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold">{rw.title}</div>
                  <div className="text-[11px] font-mono-tabular text-[var(--cadence-text-muted)]">
                    {rw.costXp} XP · Redeemed {rw.redeemedCount}×
                  </div>
                </div>
                <button
                  type="button"
                  disabled={availableXp < rw.costXp}
                  onClick={() => {
                    if (redeemReward(rw.id)) {
                      setStatusMsg(`Redeemed "${rw.title}"!`);
                      logActivity('Reward Claimed', rw.title, 'Rewards');
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] disabled:opacity-40"
                >
                  Redeem
                </button>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-[var(--cadence-text-muted)] pt-2 border-t border-[var(--cadence-border)]">
            Active workspace has {activeWorkspace.events.length} calendar sessions &amp; {activeWorkspace.notes.length} notes contributing to progress.
          </div>
        </div>
      </div>
    </div>
  );
};

export const IntegrationsHubView: React.FC = () => {
  const { activeWorkspace, setActiveNav } = useApp();
  const { omnia } = useOmnia();
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const downloadTextFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setExportMsg(`Downloaded ${filename}.`);
  };

  const handlePortabilityExport = (id: string) => {
    if (id === 'ics-export') {
      const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Cadence OMNIA//Study Calendar//EN',
      ];
      for (const ev of activeWorkspace.events) {
        const dt = ev.date.replace(/-/g, '');
        const st = ev.startTime.replace(':', '') + '00';
        const et = ev.endTime.replace(':', '') + '00';
        lines.push(
          'BEGIN:VEVENT',
          `UID:${ev.id}@cadence.omnia`,
          `DTSTART:${dt}T${st}`,
          `DTEND:${dt}T${et}`,
          `SUMMARY:${ev.title}`,
          `DESCRIPTION:${(ev.description || ev.category).replace(/\n/g, ' ')}`,
          'END:VEVENT'
        );
      }
      lines.push('END:VCALENDAR');
      downloadTextFile('cadence-study-calendar.ics', lines.join('\r\n'), 'text/calendar');
    } else if (id === 'obsidian-md') {
      const md = [
        ...activeWorkspace.notes.map(
          (n) => `---\ntitle: "${n.title}"\nsubject: "${n.subject}"\ntags: [${n.tags.join(', ')}]\n---\n\n# ${n.title}\n\n${n.content}\n`
        ),
        ...activeWorkspace.mistakes.map(
          (m) => `---\ntitle: "Mistake: ${m.title}"\nerrorType: "${m.errorType}"\n---\n\n# ${m.title}\n- Wrong: ${m.whatWentWrong}\n- Correct: ${m.correctTakeaway}\n`
        ),
      ].join('\n---\n\n');
      downloadTextFile('omnia-obsidian-notes.md', md, 'text/markdown');
    } else if (id === 'anki-tsv') {
      const rows = [
        ...activeWorkspace.mistakes.map((m) => `${m.title}: ${m.whatWentWrong}\t${m.correctTakeaway}`),
        ...omnia.glossary.map((g) => `${g.term}\t${g.definition}`),
      ].join('\n');
      downloadTextFile('omnia-anki-deck.tsv', rows, 'text/tab-separated-values');
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5">
        <h2 className="font-display text-xl font-bold tracking-tight">Deep Integration Ecosystem</h2>
        <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
          Live workspace connections, interactive academic portals, standard calendar/flashcard exports, and OAuth-gated connectors.
        </p>
      </div>

      {exportMsg && (
        <div className="px-4 py-2 rounded-xl bg-[var(--cadence-accent-soft)] text-xs font-medium">{exportMsg}</div>
      )}

      {embedUrl && (
        <div className="glass-panel p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Embedded Study Tool: {embedUrl}</span>
            <button type="button" onClick={() => setEmbedUrl(null)} className="underline">
              Close Embed
            </button>
          </div>
          <iframe
            title="External Study Tool"
            src={embedUrl}
            className="w-full h-[460px] rounded-xl border border-[var(--cadence-border)] bg-white"
          />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {OMNIA_INTEGRATIONS.map((item) => (
          <div key={item.id} className="glass-panel p-4 flex flex-col justify-between gap-3 text-xs">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--cadence-text-muted)]">{item.category}</span>
                <span
                  className={`font-semibold uppercase text-[10px] ${
                    item.status === 'live'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : item.status === 'planned'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-[var(--cadence-accent)]'
                  }`}
                >
                  {item.status === 'live' ? 'Active' : item.status === 'planned' ? 'Setup Required' : 'Ready'}
                </span>
              </div>
              <div className="font-semibold text-sm mt-1 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
                <span>{item.name}</span>
              </div>
              <p className="text-[var(--cadence-text-muted)] mt-1.5 leading-relaxed">{item.description}</p>
            </div>

            {item.status === 'live' && item.targetNav && (
              <button
                type="button"
                onClick={() => setActiveNav(item.targetNav!)}
                className="w-full py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
              >
                {item.actionLabel}
              </button>
            )}

            {item.status === 'embed' && item.externalUrl && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEmbedUrl(item.externalUrl!)}
                  className="flex-1 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
                >
                  Embed View
                </button>
                <a
                  href={item.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1 hover:bg-[var(--cadence-surface-muted)]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {item.status === 'export' && (
              <button
                type="button"
                onClick={() => handlePortabilityExport(item.id)}
                className="w-full py-2 rounded-lg border border-[var(--cadence-border)] font-medium hover:bg-[var(--cadence-surface-muted)] flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{item.actionLabel}</span>
              </button>
            )}

            {item.status === 'planned' && (
              <div className="w-full py-2 px-3 rounded-lg bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)] text-center">
                {item.actionLabel}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ExperimentalLabView: React.FC = () => {
  const { omnia, setOmniaState, updateStudio } = useOmnia();

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5">
        <h2 className="font-display text-xl font-bold tracking-tight flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-[var(--cadence-accent)]" />
          <span>Experimental Features Lab</span>
        </h2>
        <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
          Opt-in interface mechanics, shell modules, ambient geometry, and custom scoped CSS overrides.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="glass-panel p-5 space-y-3">
          <h3 className="text-sm font-semibold">Shell &amp; Interaction Experiments</h3>
          {(
            [
              ['tabBar', 'Multi-Tab Workspace Strip'],
              ['quickDock', 'Floating Quick-Access Bottom Dock'],
              ['contextMenus', 'Custom Workspace Right-Click Context Menu'],
              ['floatingControlCentre', 'Quick Control Centre Access'],
              ['constellationEasterEgg', 'Interactive Background Constellation Mesh'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--cadence-surface-muted)] cursor-pointer">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={omnia.experimentFlags[key]}
                onChange={(e) =>
                  setOmniaState((p) => ({
                    ...p,
                    experimentFlags: { ...p.experimentFlags, [key]: e.target.checked },
                  }))
                }
                className="accent-[var(--cadence-accent)]"
              />
            </label>
          ))}
        </div>

        <div className="glass-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Code className="w-4 h-4 text-[var(--cadence-accent)]" />
              <span>Custom CSS Injector</span>
            </h3>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={omnia.studio.customCssEnabled}
                onChange={(e) => updateStudio({ customCssEnabled: e.target.checked })}
                className="accent-[var(--cadence-accent)]"
              />
              <span>Enable CSS</span>
            </label>
          </div>
          <textarea
            rows={7}
            value={omnia.studio.customCss}
            onChange={(e) => updateStudio({ customCss: e.target.value })}
            placeholder=".glass-panel { border-color: rgba(59, 130, 246, 0.35); }"
            className="w-full font-mono-tabular p-3 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <button
            type="button"
            onClick={() => updateStudio({ customCss: '', customCssEnabled: false })}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
          >
            Clear &amp; Disable Custom CSS
          </button>
        </div>
      </div>
    </div>
  );
};

export const DeveloperDiagnosticsView: React.FC = () => {
  const { activeWorkspace } = useApp();
  const {
    omnia,
    setOmniaState,
    toggleHubFlag,
    exportOmniaBundleJSON,
    importOmniaBundleJSON,
    duplicateActiveWorkspace,
    activateGuestWorkspace,
  } = useOmnia();
  const { universe, toggleUniverseHub } = useUniverse();

  const [fps, setFps] = useState(60);
  const [importTxt, setImportTxt] = useState('');
  const [diagMsg, setDiagMsg] = useState<string | null>(null);
  const featureIdx = useMemo(() => new Date().getDate() % DAILY_CURIOSITIES.length, []);

  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      frames++;
      if (now - last >= 1000) {
        setFps(frames);
        frames = 0;
        last = now;
      }
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const storageKb = useMemo(() => {
    try {
      let bytes = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) bytes += (localStorage.getItem(k) || '').length * 2;
      }
      return Math.round(bytes / 1024);
    } catch {
      return 0;
    }
  }, [omnia, activeWorkspace]);

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight flex items-center gap-2">
            <Terminal className="w-5 h-5 text-[var(--cadence-accent)]" />
            <span>Developer, Feature Flags &amp; Discovery</span>
          </h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Module toggles, backup export/import, live performance diagnostics, changelog, and feature wishlist.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={duplicateActiveWorkspace}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
          >
            Duplicate Workspace
          </button>
          <button
            type="button"
            onClick={activateGuestWorkspace}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
          >
            New Guest Workspace
          </button>
          <button
            type="button"
            onClick={() => {
              const bundle = exportOmniaBundleJSON();
              const blob = new Blob([bundle], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'cadence-omnia-full-backup.json';
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Full Backup</span>
          </button>
        </div>
      </div>

      {diagMsg && (
        <div className="px-4 py-2 rounded-xl bg-[var(--cadence-accent-soft)] text-xs font-medium">{diagMsg}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
        {/* Diagnostics + Hub Flags */}
        <div className="glass-panel p-5 space-y-4">
          <h3 className="text-sm font-semibold">Live Diagnostics</h3>
          <div className="grid grid-cols-2 gap-2 font-mono-tabular">
            <div className="p-2.5 rounded-xl bg-[var(--cadence-surface-muted)]">
              <div className="text-[11px] text-[var(--cadence-text-muted)]">Render FPS</div>
              <div className="text-lg font-bold">{fps}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--cadence-surface-muted)]">
              <div className="text-[11px] text-[var(--cadence-text-muted)]">LocalStorage</div>
              <div className="text-lg font-bold">{storageKb} KB</div>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--cadence-border)]">
            <div className="font-semibold">Sidebar Hub Visibility Flags</div>
            {(Object.keys(omnia.enabledHubs) as Array<keyof OmniaHubFlags>).map((hub) => (
              <label key={hub} className="flex items-center justify-between py-1 cursor-pointer capitalize">
                <span>{hub} Hub</span>
                <input
                  type="checkbox"
                  checked={omnia.enabledHubs[hub]}
                  onChange={() => toggleHubFlag(hub)}
                  className="accent-[var(--cadence-accent)]"
                />
              </label>
            ))}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--cadence-border)] max-h-56 overflow-y-auto">
            <div className="font-semibold">Personal Universe Module Toggles (20)</div>
            {(Object.keys(universe.universeHubs) as UniverseNavSection[]).map((hub) => (
              <label key={hub} className="flex items-center justify-between py-1 cursor-pointer capitalize">
                <span>{hub.replace('-', ' ')}</span>
                <input
                  type="checkbox"
                  checked={universe.universeHubs[hub]}
                  onChange={() => toggleUniverseHub(hub)}
                  className="accent-[var(--cadence-accent)]"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Changelog & Feature of the Day */}
        <div className="glass-panel p-5 space-y-4">
          <div className="p-3 rounded-xl bg-[var(--cadence-accent-soft)] border border-[var(--cadence-accent)]/25 space-y-1">
            <div className="text-[11px] font-semibold flex items-center gap-1 text-[var(--cadence-accent)]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Discovery Highlight</span>
            </div>
            <div className="font-semibold">{DAILY_CURIOSITIES[featureIdx].title}</div>
            <p className="text-[var(--cadence-text-muted)]">{DAILY_CURIOSITIES[featureIdx].fact}</p>
          </div>

          <h3 className="text-sm font-semibold">What’s New Changelog</h3>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {OMNIA_CHANGELOG.map((rel) => (
              <div key={rel.version} className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] space-y-1">
                <div className="font-semibold">
                  {rel.version} · {rel.title}
                </div>
                <ul className="space-y-1 text-[var(--cadence-text-muted)]">
                  {rel.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Wishlist Voting + Backup Restore */}
        <div className="glass-panel p-5 space-y-4">
          <h3 className="text-sm font-semibold">Feature Wishlist &amp; Voting</h3>
          <div className="space-y-2">
            {omnia.wishlist.map((w) => (
              <div
                key={w.id}
                className="p-2.5 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-medium">{w.title}</div>
                  <div className="text-[10px] text-[var(--cadence-text-muted)]">{w.status}</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setOmniaState((p) => ({
                      ...p,
                      wishlist: p.wishlist.map((x) =>
                        x.id === w.id
                          ? { ...x, voted: !x.voted, votes: x.voted ? x.votes - 1 : x.votes + 1 }
                          : x
                      ),
                    }))
                  }
                  className={`px-2.5 py-1 rounded-lg border flex items-center gap-1 font-mono-tabular ${
                    w.voted
                      ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent'
                      : 'border-[var(--cadence-border)]'
                  }`}
                >
                  <Heart className="w-3 h-3" />
                  <span>{w.votes}</span>
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--cadence-border)]">
            <label className="font-semibold block">Restore Full Workspace Bundle JSON</label>
            <textarea
              rows={3}
              value={importTxt}
              onChange={(e) => setImportTxt(e.target.value)}
              placeholder="Paste exported cadence-omnia backup JSON..."
              className="w-full p-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <button
              type="button"
              onClick={() => {
                const ok = importOmniaBundleJSON(importTxt);
                setDiagMsg(ok ? 'Restored workspace bundle successfully.' : 'Invalid backup JSON.');
                if (ok) setImportTxt('');
              }}
              className="w-full py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center justify-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Restore Bundle</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
