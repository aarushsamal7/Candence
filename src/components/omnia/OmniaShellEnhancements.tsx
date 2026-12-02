import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppWindow,
  BellOff,
  BookOpen,
  Columns2,
  Compass,
  Download,
  Eye,
  Grid,
  Maximize2,
  Minimize2,
  Move,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Undo2,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { audioEngine } from '../../audio/audioEngine';
import { useApp } from '../../context/AppContext';
import { useOmnia } from '../../context/OmniaContext';
import { OMNIA_APP_LAUNCHER } from '../../data/omniaData';
import { NavSection } from '../../types';
import { NAV_ITEMS } from '../Sidebar';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return res.outcome === 'accepted';
  };

  const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);

  return { canInstall: Boolean(deferredPrompt), isInstalled, isIOS, promptInstall };
}

export const OmniaOfflineBanner: React.FC = () => {
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (online) return null;

  return (
    <div
      role="status"
      className="px-4 py-1.5 text-xs bg-amber-500/15 border-b border-amber-500/30 text-amber-800 dark:text-amber-200 flex items-center justify-center gap-2"
    >
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline mode active — local calendar, notes, calculator, and file vault continue working.</span>
    </div>
  );
};

export const OmniaTabStrip: React.FC = () => {
  const { activeNav, setActiveNav } = useApp();
  const { omnia, selectTab, closeTab, openInTab } = useOmnia();

  if (!omnia.experimentFlags.tabBar) return null;

  return (
    <div className="omnia-tab-strip px-4 lg:px-6 pt-2 pb-1 flex items-center gap-1.5 overflow-x-auto border-b border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]">
      {omnia.tabs.map((tab) => {
        const active = tab.id === omnia.activeTabId || tab.nav === activeNav;
        return (
          <div
            key={tab.id}
            className={`relative group flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border transition-colors shrink-0 ${
              active
                ? 'border-[var(--cadence-accent)]/50 font-medium'
                : 'border-transparent text-[var(--cadence-text-muted)] hover:bg-[var(--cadence-surface)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId="omnia-tab-active"
                aria-hidden="true"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-[var(--cadence-surface-solid)] shadow-xs -z-0"
              />
            )}
            <button
              type="button"
              onClick={() => selectTab(tab.id)}
              className="relative z-10 capitalize truncate max-w-36"
            >
              {tab.label}
            </button>
            {omnia.tabs.length > 1 && (
              <button
                type="button"
                onClick={() => closeTab(tab.id)}
                aria-label={`Close ${tab.label} tab`}
                className="relative z-10 p-0.5 rounded hover:bg-[var(--cadence-surface-muted)] opacity-60 group-hover:opacity-100"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => {
          const item = NAV_ITEMS.find((n) => n.id === activeNav);
          openInTab(activeNav, item?.label ?? activeNav);
        }}
        title="Pin current view as workspace tab"
        aria-label="Pin current view as workspace tab"
        className="p-1 rounded-lg text-[var(--cadence-text-muted)] hover:text-[var(--cadence-text)] hover:bg-[var(--cadence-surface)] shrink-0"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
      {omnia.studio.readingMode && (
        <button
          type="button"
          onClick={() => setActiveNav(activeNav)}
          className="ml-auto text-[11px] text-[var(--cadence-accent)]"
        >
          Reading Mode
        </button>
      )}
    </div>
  );
};

export const OmniaQuickDock: React.FC = () => {
  const { activeNav, setActiveNav } = useApp();
  const { omnia, setLauncherOpen, setControlCentreOpen, setOmniaState } = useOmnia();

  if (!omnia.experimentFlags.quickDock) return null;

  return (
    <div className="omnia-dock-bar fixed bottom-[74px] left-1/2 -translate-x-1/2 z-30 hidden md:flex items-center gap-1 px-2.5 py-1.5 glass-panel shadow-xl">
      <button
        type="button"
        onClick={() => setLauncherOpen(true)}
        title="App Launcher (Ctrl/Cmd+Shift+L)"
        aria-label="Open App Launcher"
        className="p-2 rounded-lg hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-accent)]"
      >
        <Grid className="w-4 h-4" />
      </button>
      <div className="w-px h-4 bg-[var(--cadence-border)] mx-0.5" />
      {omnia.pinnedDock.map((navId) => {
        const meta = NAV_ITEMS.find((n) => n.id === navId);
        if (!meta) return null;
        const Icon = meta.icon;
        const active = activeNav === navId;
        return (
          <motion.button
            key={navId}
            type="button"
            whileHover={{ y: -3, scale: 1.14 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 450, damping: 24 }}
            onClick={() => setActiveNav(navId)}
            title={meta.label}
            aria-label={meta.label}
            className={`relative p-2 rounded-lg transition-colors ${
              active
                ? 'text-[var(--cadence-accent-fg)]'
                : 'hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-text)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId="omnia-dock-active"
                aria-hidden="true"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className="absolute inset-0 rounded-lg bg-[var(--cadence-accent)] shadow-sm -z-0"
              />
            )}
            <Icon className="relative z-10 w-4 h-4" />
          </motion.button>
        );
      })}
      <div className="w-px h-4 bg-[var(--cadence-border)] mx-0.5" />
      <button
        type="button"
        onClick={() =>
          setOmniaState((p) => ({
            ...p,
            splitView: { ...p.splitView, enabled: !p.splitView.enabled },
          }))
        }
        title="Toggle Split-Screen"
        aria-label="Toggle Split-Screen"
        className={`p-2 rounded-lg transition-colors ${
          omnia.splitView.enabled
            ? 'bg-[var(--cadence-accent-soft)] text-[var(--cadence-accent)]'
            : 'hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)]'
        }`}
      >
        <Columns2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => setOmniaState((p) => ({ ...p, pip: { ...p.pip, open: !p.pip.open } }))}
        title="Floating PiP Study Window"
        aria-label="Toggle Floating Study Window"
        className={`p-2 rounded-lg transition-colors ${
          omnia.pip.open
            ? 'bg-[var(--cadence-accent-soft)] text-[var(--cadence-accent)]'
            : 'hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)]'
        }`}
      >
        <AppWindow className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => setControlCentreOpen(true)}
        title="Floating Control Centre"
        aria-label="Open Floating Control Centre"
        className="p-2 rounded-lg hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)]"
      >
        <Sliders className="w-4 h-4" />
      </button>
    </div>
  );
};

export const OmniaPiPWindow: React.FC = () => {
  const {
    pomodoro,
    startPomodoro,
    pausePomodoro,
    resetPomodoro,
    stopwatch,
    stopwatchElapsedMs,
    startStopwatch,
    pauseStopwatch,
    ambientVolume,
    setAmbientVolume,
    stopAllAmbientSounds,
  } = useApp();
  const { omnia, setOmniaState } = useOmnia();

  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  if (!omnia.pip.open) return null;

  const { x, y, width, height, mode } = omnia.pip;

  const startDrag = (e: React.PointerEvent) => {
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: x, origY: y };
    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      const nx = Math.max(8, Math.min(window.innerWidth - 200, dragRef.current.origX + (ev.clientX - dragRef.current.startX)));
      const ny = Math.max(8, Math.min(window.innerHeight - 140, dragRef.current.origY + (ev.clientY - dragRef.current.startY)));
      setOmniaState((p) => ({ ...p, pip: { ...p.pip, x: nx, y: ny } }));
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const mins = String(Math.floor(pomodoro.remainingSeconds / 60)).padStart(2, '0');
  const secs = String(pomodoro.remainingSeconds % 60).padStart(2, '0');
  const swSecs = Math.floor(stopwatchElapsedMs / 1000);
  const swFmt = `${String(Math.floor(swSecs / 60)).padStart(2, '0')}:${String(swSecs % 60).padStart(2, '0')}`;

  return (
    <div
      role="region"
      aria-label="Floating Picture-in-Picture Study Window"
      className="fixed z-40 glass-panel bg-[var(--cadence-surface-solid)] shadow-2xl flex flex-col overflow-hidden resize"
      style={{ left: x, top: y, width, height, minWidth: 260, minHeight: 190 }}
    >
      <div
        onPointerDown={startDrag}
        className="flex items-center justify-between px-3 py-2 border-b border-[var(--cadence-border)] cursor-move select-none bg-[var(--cadence-surface-muted)]"
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Move className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
          <span>PiP Study Window</span>
        </div>
        <button
          type="button"
          onClick={() => setOmniaState((p) => ({ ...p, pip: { ...p.pip, open: false } }))}
          aria-label="Close PiP window"
          className="p-1 rounded hover:bg-[var(--cadence-surface)]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-1 px-2 pt-2">
        {(['timer', 'stopwatch', 'scratchpad', 'ambience'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setOmniaState((p) => ({ ...p, pip: { ...p.pip, mode: m } }))}
            className={`px-2 py-1 rounded text-[11px] capitalize ${
              mode === m
                ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium'
                : 'text-[var(--cadence-text-muted)] hover:bg-[var(--cadence-surface-muted)]'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="flex-1 p-3 overflow-auto flex flex-col justify-between">
        {mode === 'timer' && (
          <div className="text-center space-y-2">
            <div className="text-xs text-[var(--cadence-text-muted)] capitalize">{pomodoro.mode.replace('-', ' ')}</div>
            <div className="font-mono-tabular text-3xl font-bold">
              {mins}:{secs}
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={pomodoro.running ? pausePomodoro : startPomodoro}
                className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs flex items-center gap-1"
              >
                {pomodoro.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{pomodoro.running ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={resetPomodoro}
                aria-label="Reset timer"
                className="p-1.5 rounded-lg border border-[var(--cadence-border)]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {mode === 'stopwatch' && (
          <div className="text-center space-y-2">
            <div className="text-xs text-[var(--cadence-text-muted)]">Elapsed Study Stopwatch</div>
            <div className="font-mono-tabular text-3xl font-bold">{swFmt}</div>
            <button
              type="button"
              onClick={stopwatch.running ? pauseStopwatch : startStopwatch}
              className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs"
            >
              {stopwatch.running ? 'Pause' : 'Start'}
            </button>
          </div>
        )}

        {mode === 'scratchpad' && (
          <textarea
            value={omnia.scratchpadText}
            onChange={(e) => setOmniaState((p) => ({ ...p, scratchpadText: e.target.value }))}
            aria-label="Floating scratchpad notes"
            className="w-full h-full min-h-[110px] text-xs bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] rounded-lg p-2 resize-none focus:outline-none"
          />
        )}

        {mode === 'ambience' && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5" />
                Ambient Master
              </span>
              <span className="font-mono-tabular">{ambientVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={ambientVolume}
              onChange={(e) => setAmbientVolume(Number(e.target.value))}
              className="w-full accent-[var(--cadence-accent)]"
            />
            <button
              type="button"
              onClick={stopAllAmbientSounds}
              className="w-full py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
            >
              Mute All Ambient Channels
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const OmniaAppLauncherModal: React.FC = () => {
  const { setActiveNav } = useApp();
  const { launcherOpen, setLauncherOpen, omnia, togglePinDock } = useOmnia();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OMNIA_APP_LAUNCHER.filter(
      (item) =>
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.includes(q))
    );
  }, [query]);

  return (
    <AnimatePresence>
      {launcherOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setLauncherOpen(false)}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-label="OMNIA App Launcher"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="relative z-10 w-full max-w-3xl glass-panel bg-[var(--cadence-surface-solid)] shadow-2xl overflow-hidden"
          >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--cadence-border)]">
          <Grid className="w-4 h-4 text-[var(--cadence-accent)]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search apps, labs, utilities, studio, integrations..."
            className="w-full bg-transparent text-sm focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setLauncherOpen(false)}
            aria-label="Close app launcher"
            className="p-1 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 max-h-[70vh] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filtered.map((app) => {
            const pinned = omnia.pinnedDock.includes(app.nav);
            return (
              <div
                key={app.id}
                className="p-3 rounded-xl border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)] flex flex-col justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav(app.nav);
                    setLauncherOpen(false);
                  }}
                  className="text-left"
                >
                  <div className="text-[11px] text-[var(--cadence-text-muted)]">{app.category}</div>
                  <div className="font-semibold text-sm mt-0.5">{app.label}</div>
                  <p className="text-xs text-[var(--cadence-text-muted)] mt-1">{app.description}</p>
                </button>
                <div className="flex items-center justify-between pt-1 border-t border-[var(--cadence-border)]">
                  <button
                    type="button"
                    onClick={() => togglePinDock(app.nav)}
                    className="text-[11px] text-[var(--cadence-accent)] hover:underline"
                  >
                    {pinned ? 'Unpin from Dock' : 'Pin to Dock'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNav(app.nav);
                      setLauncherOpen(false);
                    }}
                    className="text-[11px] font-medium hover:underline"
                  >
                    Open →
                  </button>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full py-10 text-center text-sm text-[var(--cadence-text-muted)]">
              No matching modules found for "{query}".
            </div>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const OmniaControlCentreModal: React.FC = () => {
  const { settings, updateSettings, setActiveNav } = useApp();
  const {
    omnia,
    controlCentreOpen,
    setControlCentreOpen,
    updateStudio,
    setOmniaState,
    canUndo,
    canRedo,
    undoOmnia,
    redoOmnia,
  } = useOmnia();
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();

  if (!controlCentreOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end p-4 pt-16">
      <div
        className="fixed inset-0 bg-black/35"
        onClick={() => setControlCentreOpen(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-label="Floating Control Centre"
        className="relative z-10 w-80 max-w-[92vw] glass-panel bg-[var(--cadence-surface-solid)] shadow-2xl p-4 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[var(--cadence-border)] pb-2.5">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Sliders className="w-4 h-4 text-[var(--cadence-accent)]" />
            <span>Quick Control Centre</span>
          </div>
          <button
            type="button"
            onClick={() => setControlCentreOpen(false)}
            aria-label="Close control centre"
            className="p-1 rounded hover:bg-[var(--cadence-surface-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => updateSettings({ doNotDisturb: !settings.doNotDisturb })}
            className={`p-2.5 rounded-xl border text-left flex items-center gap-2 ${
              settings.doNotDisturb
                ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]'
            }`}
          >
            <BellOff className="w-4 h-4 shrink-0" />
            <span>Do Not Disturb</span>
          </button>

          <button
            type="button"
            onClick={() => updateStudio({ readingMode: !omnia.studio.readingMode })}
            className={`p-2.5 rounded-xl border text-left flex items-center gap-2 ${
              omnia.studio.readingMode
                ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Reading Mode</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setOmniaState((p) => ({
                ...p,
                splitView: { ...p.splitView, enabled: !p.splitView.enabled },
              }))
            }
            className={`p-2.5 rounded-xl border text-left flex items-center gap-2 ${
              omnia.splitView.enabled
                ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]'
            }`}
          >
            <Columns2 className="w-4 h-4 shrink-0" />
            <span>Split Screen</span>
          </button>

          <button
            type="button"
            onClick={() => setOmniaState((p) => ({ ...p, pip: { ...p.pip, open: !p.pip.open } }))}
            className={`p-2.5 rounded-xl border text-left flex items-center gap-2 ${
              omnia.pip.open
                ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]'
            }`}
          >
            <AppWindow className="w-4 h-4 shrink-0" />
            <span>Floating PiP</span>
          </button>

          <button
            type="button"
            onClick={() => updateStudio({ dyslexiaFont: !omnia.studio.dyslexiaFont })}
            className={`p-2.5 rounded-xl border text-left flex items-center gap-2 ${
              omnia.studio.dyslexiaFont
                ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]'
            }`}
          >
            <Eye className="w-4 h-4 shrink-0" />
            <span>Dyslexia Font</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setOmniaState((p) => ({
                ...p,
                experimentFlags: {
                  ...p.experimentFlags,
                  fullscreenAmbience: !p.experimentFlags.fullscreenAmbience,
                },
              }))
            }
            className="p-2.5 rounded-xl border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)] text-left flex items-center gap-2"
          >
            <Maximize2 className="w-4 h-4 shrink-0" />
            <span>Full Ambience</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="cc-ambient-scene" className="text-xs font-medium text-[var(--cadence-text-muted)]">
            Live Environment Scene
          </label>
          <select
            id="cc-ambient-scene"
            value={omnia.studio.ambientScene}
            onChange={(e) => updateStudio({ ambientScene: e.target.value as typeof omnia.studio.ambientScene })}
            className="w-full text-xs px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          >
            <option value="none">None (Clean Canvas)</option>
            <option value="rain">Rain on Window</option>
            <option value="snow">Gentle Snowfall</option>
            <option value="fireflies">Forest Fireflies</option>
            <option value="ocean">Ocean Shimmer</option>
            <option value="fireplace">Fireplace Embers</option>
            <option value="starfield">Deep Starfield</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--cadence-border)]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={undoOmnia}
              disabled={!canUndo}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs flex items-center gap-1 disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={redoOmnia}
              disabled={!canRedo}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs flex items-center gap-1 disabled:opacity-40"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>Redo</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setControlCentreOpen(false);
              setActiveNav('studio');
            }}
            className="text-xs font-medium text-[var(--cadence-accent)] hover:underline"
          >
            Open Studio
          </button>
        </div>

        {(canInstall || (!isInstalled && isIOS)) && (
          <div className="pt-2 border-t border-[var(--cadence-border)] text-xs">
            {canInstall ? (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="w-full py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install Cadence App</span>
              </button>
            ) : (
              <p className="text-[11px] text-[var(--cadence-text-muted)]">
                To install on iOS: tap Share in Safari, then choose “Add to Home Screen”.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const OmniaContextMenu: React.FC = () => {
  const { setActiveNav, openNewEventModal } = useApp();
  const { contextMenu, setContextMenu, setLauncherOpen, setOmniaState, undoOmnia, canUndo } = useOmnia();

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [contextMenu, setContextMenu]);

  if (!contextMenu) return null;

  const left = Math.min(contextMenu.x, window.innerWidth - 220);
  const top = Math.min(contextMenu.y, window.innerHeight - 250);

  return (
    <div
      role="menu"
      className="fixed z-50 w-52 glass-panel bg-[var(--cadence-surface-solid)] shadow-2xl p-1.5 text-xs space-y-0.5"
      style={{ left, top }}
    >
      <button
        type="button"
        onClick={() => openNewEventModal()}
        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
      >
        New Calendar Event
      </button>
      <button
        type="button"
        onClick={() => setLauncherOpen(true)}
        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
      >
        Open App Launcher
      </button>
      <button
        type="button"
        onClick={() => setOmniaState((p) => ({ ...p, splitView: { ...p.splitView, enabled: !p.splitView.enabled } }))}
        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
      >
        Toggle Split-Screen
      </button>
      <button
        type="button"
        onClick={() => setOmniaState((p) => ({ ...p, pip: { ...p.pip, open: !p.pip.open } }))}
        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
      >
        Toggle Floating PiP
      </button>
      <button
        type="button"
        onClick={() => setActiveNav('utilities')}
        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
      >
        Jump to Utilities Hub
      </button>
      <button
        type="button"
        onClick={() => setActiveNav('studio')}
        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
      >
        Personalisation Studio
      </button>
      {canUndo && (
        <button
          type="button"
          onClick={undoOmnia}
          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)] border-t border-[var(--cadence-border)]"
        >
          Undo Last Studio Action
        </button>
      )}
    </div>
  );
};

export const OmniaFullscreenAmbience: React.FC = () => {
  const { settings, pomodoro, musicState, ambientLevels } = useApp();
  const { omnia, setOmniaState, updateStudio } = useOmnia();
  const [now, setNow] = useState(() => new Date());
  const [freqBars, setFreqBars] = useState<number[]>(() => Array(24).fill(18));

  const hasAudio = musicState.playing || Object.values(ambientLevels).some((v) => v > 0);

  useEffect(() => {
    if (!omnia.experimentFlags.fullscreenAmbience) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [omnia.experimentFlags.fullscreenAmbience]);

  useEffect(() => {
    if (!omnia.experimentFlags.fullscreenAmbience || !omnia.studio.soundReactive || !hasAudio) return;
    const id = window.setInterval(() => {
      setFreqBars(audioEngine.getFrequencyBars(24));
    }, 80);
    return () => window.clearInterval(id);
  }, [omnia.experimentFlags.fullscreenAmbience, omnia.studio.soundReactive, hasAudio]);

  if (!omnia.experimentFlags.fullscreenAmbience) return null;

  const mins = String(Math.floor(pomodoro.remainingSeconds / 60)).padStart(2, '0');
  const secs = String(pomodoro.remainingSeconds % 60).padStart(2, '0');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-slate-950/82 backdrop-blur-xl text-white flex flex-col items-center justify-center p-6"
    >
      <button
        type="button"
        onClick={() =>
          setOmniaState((p) => ({
            ...p,
            experimentFlags: { ...p.experimentFlags, fullscreenAmbience: false },
          }))
        }
        className="absolute top-6 right-6 px-3.5 py-2 rounded-xl border border-white/20 hover:bg-white/10 text-xs flex items-center gap-1.5"
      >
        <Minimize2 className="w-4 h-4" />
        <span>Exit Ambience Mode</span>
      </button>

      <div className="text-center space-y-5 max-w-lg w-full">
        <div className="text-xs tracking-[0.2em] text-sky-300">Deep Ambience Space</div>
        <div className="font-mono-tabular text-6xl sm:text-7xl font-bold tracking-tight">
          {now.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: settings.timeFormat === '12h',
          })}
        </div>
        <div className="text-sm text-slate-300">
          {now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
        </div>

        {omnia.studio.soundReactive && (
          <div className="flex items-end justify-center gap-1 h-12 px-4">
            {freqBars.map((val, i) => (
              <div
                key={i}
                className="w-1.5 rounded-full bg-sky-400/80 transition-[height] duration-75"
                style={{ height: `${hasAudio ? Math.max(14, Math.min(100, val)) : 14}%` }}
              />
            ))}
          </div>
        )}

        <div className="p-4 rounded-2xl bg-white/10 border border-white/15 space-y-2">
          <div className="text-xs text-slate-300">
            Active Focus Timer: <span className="font-mono-tabular font-semibold text-white">{mins}:{secs}</span>
          </div>
          <div className="flex flex-wrap justify-center gap-1.5 pt-1">
            {(['rain', 'snow', 'fireflies', 'ocean', 'fireplace', 'starfield', 'liquid-glass-orb', 'aurora-3d'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => updateStudio({ ambientScene: sc })}
                className={`px-2.5 py-1 rounded-lg text-xs capitalize ${
                  omnia.studio.ambientScene === sc ? 'bg-sky-500 text-white' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                {sc.replace(/-/g, ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export const OmniaDiscoveryBar: React.FC = () => {
  const { setActiveNav } = useApp();
  const { omnia, setOmniaState, setLauncherOpen } = useOmnia();

  if (omnia.tourDismissed) return null;

  return (
    <div className="mb-4 px-4 py-2.5 glass-panel-muted flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2 min-w-0">
        <Compass className="w-4 h-4 text-[var(--cadence-accent)] shrink-0" />
        <span className="truncate">
          <strong>OMNIA Workspace Ready:</strong> Press <kbd className="font-mono-tabular px-1 py-0.5 rounded border border-[var(--cadence-border)]">Ctrl/Cmd+Shift+L</kbd> for App Launcher, right-click for quick actions, or explore Labs &amp; Utilities.
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setLauncherOpen(true)}
          className="px-2.5 py-1 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium flex items-center gap-1"
        >
          <Sparkles className="w-3 h-3" />
          <span>Explore Launcher</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveNav('studio')}
          className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface)]"
        >
          Studio
        </button>
        <button
          type="button"
          onClick={() => setOmniaState((p) => ({ ...p, tourDismissed: true }))}
          aria-label="Dismiss OMNIA discovery tip"
          className="p-1 rounded hover:bg-[var(--cadence-surface)]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const OmniaSplitSecondaryPane: React.FC<{
  renderSection: (nav: NavSection) => React.ReactNode;
}> = ({ renderSection }) => {
  const { omnia, setOmniaState } = useOmnia();

  if (!omnia.splitView.enabled) return null;

  return (
    <section
      aria-label="Split Screen Secondary Workspace"
      className="glass-panel p-4 flex flex-col gap-3 min-h-[540px]"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--cadence-border)]">
        <div className="flex items-center gap-2">
          <Columns2 className="w-4 h-4 text-[var(--cadence-accent)]" />
          <select
            aria-label="Secondary split view"
            value={omnia.splitView.secondaryNav}
            onChange={(e) =>
              setOmniaState((p) => ({
                ...p,
                splitView: { ...p.splitView, secondaryNav: e.target.value as NavSection },
              }))
            }
            className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          >
            {NAV_ITEMS.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() =>
            setOmniaState((p) => ({ ...p, splitView: { ...p.splitView, enabled: false } }))
          }
          className="text-xs px-2 py-1 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
        >
          Close Split
        </button>
      </div>
      <div className="flex-1 overflow-auto">{renderSection(omnia.splitView.secondaryNav)}</div>
    </section>
  );
};
