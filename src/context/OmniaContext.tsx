import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { NavSection } from '../types';
import {
  DEFAULT_AUTOMATIONS,
  DEFAULT_BOOKMARKS,
  DEFAULT_CHALLENGES,
  DEFAULT_CUSTOM_WIDGETS,
  DEFAULT_DB_TABLES,
  DEFAULT_GLOSSARY,
  DEFAULT_KNOWLEDGE_EDGES,
  DEFAULT_KNOWLEDGE_NODES,
  DEFAULT_REWARDS,
  DEFAULT_SHORTCUTS,
  DEFAULT_SNIPPETS,
  DEFAULT_WHITEBOARD_CONNECTORS,
  DEFAULT_WHITEBOARD_ITEMS,
  DEFAULT_WISHLIST,
} from '../data/omniaData';
import {
  OmniaHubFlags,
  OmniaState,
  OmniaStudioConfig,
  OmniaTabItem,
} from '../types/omnia';
import { useApp } from './AppContext';
import {
  AutomationRule,
  AutomationTriggerType,
  computeGamificationSummary,
  GamificationSummary,
  shouldTriggerAutomation,
} from '../utils/omniaAutomation';
import { toDateKey } from '../utils/calendarMath';

const OMNIA_STORAGE_KEY = 'omnia_expansion_v1';

export const DEFAULT_STUDIO_CONFIG: OmniaStudioConfig = {
  wallpaperUrl: '',
  videoUrl: '',
  wallpaperOpacity: 28,
  ambientScene: 'none',
  particleMode: 'none',
  spotlightEnabled: false,
  card3DTilt: true,
  kineticTypography: true,
  soundReactive: true,
  seasonalTheme: 'auto',
  cursorStyle: 'default',
  fontWeight: 400,
  letterSpacingEm: 0,
  lineHeight: 1.5,
  scalePct: 100,
  borderThickness: 1,
  shadowDepth: 'soft',
  transitionMs: 220,
  scrollbarStyle: 'subtle',
  dyslexiaFont: false,
  reducedTransparency: false,
  readingMode: false,
  colorBlindFilter: 'none',
  performanceMode: 'balanced',
  lowBandwidthMode: false,
  customCss: '',
  customCssEnabled: false,
  glassMaterial: 'liquid',
  motionProfile: 'liquid-spring',
  motionIntensity: 85,
  parallaxStrength: 65,
  pageTransition: 'fade-slide',
  meshGradient: 'aurora',
  cursorEngine: 'off',
  magneticButtons: true,
  magneticRadiusPx: 72,
  soundSensitivity: 100,
  smoothScroll: true,
  visualizerStyle: 'bars',
  backgroundPaused: false,
};

export const DEFAULT_OMNIA_STATE: OmniaState = {
  sidebarCollapsed: false,
  tabs: [{ id: 'tab-home', nav: 'home', label: 'Home', pinned: true }],
  activeTabId: 'tab-home',
  splitView: { enabled: false, secondaryNav: 'notes' },
  pip: {
    open: false,
    x: typeof window !== 'undefined' ? Math.max(320, window.innerWidth - 360) : 960,
    y: 96,
    width: 320,
    height: 240,
    mode: 'timer',
  },
  pinnedDock: ['home', 'calendar', 'tasks', 'notes', 'diary', 'memories', 'vault', 'virtual-room'],
  recentNavs: ['home'],
  favoriteTools: ['calc', 'graph', 'periodic', 'qr'],
  studio: DEFAULT_STUDIO_CONFIG,
  scratchpadText: '# Quick Scratchpad\nJot down formulas, reminders, or problem outlines here.',
  scratchpadMarkdown: '# Study Synthesis\n\n- **Core Idea**: Connect theory to worked examples.\n- **Action**: Log every error pattern in Mistake Notebook.\n',
  snippets: DEFAULT_SNIPPETS,
  glossary: DEFAULT_GLOSSARY,
  bookmarks: DEFAULT_BOOKMARKS,
  knowledgeNodes: DEFAULT_KNOWLEDGE_NODES,
  knowledgeEdges: DEFAULT_KNOWLEDGE_EDGES,
  whiteboardItems: DEFAULT_WHITEBOARD_ITEMS,
  whiteboardStrokes: [],
  whiteboardConnectors: DEFAULT_WHITEBOARD_CONNECTORS,
  databaseTables: DEFAULT_DB_TABLES,
  automations: DEFAULT_AUTOMATIONS,
  automationLogs: [],
  files: [],
  fileFolders: ['General', 'Lecture PDFs', 'Diagrams', 'Revision Sheets'],
  fileFolderOverrides: {},
  profile: {
    displayName: 'Academic Scholar',
    handle: '@scholar',
    role: 'Learner & Researcher',
    bio: 'Building deep focus habits, interconnected concept maps, and rigorous exam mastery.',
    avatarUrl: '',
    coverGradient: 'linear-gradient(125deg, #0ea5e9 0%, #2563eb 52%, #14b8a6 100%)',
    interests: ['Mathematics', 'Physics', 'Systems Design', 'Deep Focus'],
    links: [{ label: 'Study Portal', url: 'https://scholar.google.com' }],
    privacyMode: 'friends',
    guestModeActive: false,
  },
  extraXp: 0,
  spentXp: 0,
  rewards: DEFAULT_REWARDS,
  challenges: DEFAULT_CHALLENGES,
  gamificationPrivateMode: false,
  shortcuts: DEFAULT_SHORTCUTS,
  searchHistory: [],
  savedSearches: ['type:note ', 'type:mistake ', 'type:file '],
  notificationPrefs: {
    soundStyle: 'chime',
    focusModeFilter: 'all',
    digestEnabled: true,
  },
  customWidgets: DEFAULT_CUSTOM_WIDGETS,
  wishlist: DEFAULT_WISHLIST,
  activityLog: [],
  enabledHubs: {
    studio: true,
    utilities: true,
    knowledge: true,
    labs: true,
    automation: true,
    files: true,
    profile: true,
    integrations: true,
    lab: true,
    developer: true,
  },
  experimentFlags: {
    floatingControlCentre: true,
    contextMenus: true,
    tabBar: true,
    quickDock: true,
    fullscreenAmbience: false,
    constellationEasterEgg: false,
  },
  tourDismissed: false,
};

function loadOmniaState(): OmniaState {
  try {
    const raw = localStorage.getItem(OMNIA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OmniaState>;
      return {
        ...DEFAULT_OMNIA_STATE,
        ...parsed,
        studio: { ...DEFAULT_STUDIO_CONFIG, ...(parsed.studio ?? {}) },
        splitView: { ...DEFAULT_OMNIA_STATE.splitView, ...(parsed.splitView ?? {}) },
        pip: { ...DEFAULT_OMNIA_STATE.pip, ...(parsed.pip ?? {}) },
        profile: { ...DEFAULT_OMNIA_STATE.profile, ...(parsed.profile ?? {}) },
        notificationPrefs: { ...DEFAULT_OMNIA_STATE.notificationPrefs, ...(parsed.notificationPrefs ?? {}) },
        enabledHubs: { ...DEFAULT_OMNIA_STATE.enabledHubs, ...(parsed.enabledHubs ?? {}) },
        experimentFlags: { ...DEFAULT_OMNIA_STATE.experimentFlags, ...(parsed.experimentFlags ?? {}) },
      };
    }
  } catch {
    // ignore storage read error
  }
  return DEFAULT_OMNIA_STATE;
}

export interface ContextMenuState {
  x: number;
  y: number;
  label?: string;
}

interface OmniaContextValue {
  omnia: OmniaState;
  setOmniaState: (updater: (prev: OmniaState) => OmniaState, recordUndo?: boolean) => void;
  updateStudio: (patch: Partial<OmniaStudioConfig>) => void;
  resetStudio: () => void;
  canUndo: boolean;
  canRedo: boolean;
  undoOmnia: () => void;
  redoOmnia: () => void;
  logActivity: (action: string, detail: string, module: string) => void;

  // Shell & Multi-view
  launcherOpen: boolean;
  setLauncherOpen: (open: boolean) => void;
  controlCentreOpen: boolean;
  setControlCentreOpen: (open: boolean) => void;
  contextMenu: ContextMenuState | null;
  setContextMenu: (menu: ContextMenuState | null) => void;
  openInTab: (nav: NavSection, label: string) => void;
  closeTab: (tabId: string) => void;
  selectTab: (tabId: string) => void;
  togglePinDock: (nav: NavSection) => void;
  toggleHubFlag: (hub: keyof OmniaHubFlags) => void;
  toggleSidebarCollapsed: () => void;

  // Workspace expansion actions
  duplicateActiveWorkspace: () => void;
  activateGuestWorkspace: () => void;
  exportOmniaBundleJSON: () => string;
  importOmniaBundleJSON: (json: string) => boolean;

  // Automations & Gamification
  gamification: GamificationSummary;
  availableXp: number;
  runAutomationRule: (ruleId: string, dryRun?: boolean) => void;
  triggerAutomationsForEvent: (trigger: AutomationTriggerType, subjectContext?: string) => void;
  redeemReward: (rewardId: string) => boolean;
  recordSearchQuery: (q: string) => void;
  toggleSavedSearch: (q: string) => void;
}

const OmniaContext = createContext<OmniaContextValue | null>(null);

export const OmniaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeNav,
    setActiveNav,
    activeWorkspace,
    mutateWorkspace,
    createWorkspace,
    updateBlockerSettings,
    exportAllDataJSON,
    importAllDataJSON,
  } = useApp();

  const initial = useMemo(() => loadOmniaState(), []);
  const [omnia, setOmniaRaw] = useState<OmniaState>(initial);
  const [undoStack, setUndoStack] = useState<OmniaState[]>([]);
  const [redoStack, setRedoStack] = useState<OmniaState[]>([]);

  const [launcherOpen, setLauncherOpen] = useState(false);
  const [controlCentreOpen, setControlCentreOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  const setOmniaState = useCallback(
    (updater: (prev: OmniaState) => OmniaState, recordUndo = false) => {
      setOmniaRaw((prev) => {
        const next = updater(prev);
        if (recordUndo && next !== prev) {
          setUndoStack((st) => [...st.slice(-19), prev]);
          setRedoStack([]);
        }
        return next;
      });
    },
    []
  );

  const undoOmnia = useCallback(() => {
    setUndoStack((st) => {
      if (st.length === 0) return st;
      const last = st[st.length - 1];
      setOmniaRaw((curr) => {
        setRedoStack((r) => [...r.slice(-19), curr]);
        return last;
      });
      return st.slice(0, -1);
    });
  }, []);

  const redoOmnia = useCallback(() => {
    setRedoStack((st) => {
      if (st.length === 0) return st;
      const next = st[st.length - 1];
      setOmniaRaw((curr) => {
        setUndoStack((u) => [...u.slice(-19), curr]);
        return next;
      });
      return st.slice(0, -1);
    });
  }, []);

  // Persist OMNIA state
  useEffect(() => {
    try {
      localStorage.setItem(OMNIA_STORAGE_KEY, JSON.stringify(omnia));
    } catch {
      // ignore quota
    }
  }, [omnia]);

  // Apply OMNIA Studio CSS vars, classes & scoped Custom CSS
  useEffect(() => {
    const root = document.documentElement;
    const s = omnia.studio;

    root.style.setProperty('--omnia-font-weight', String(s.fontWeight));
    root.style.setProperty('--omnia-letter-spacing', `${s.letterSpacingEm}em`);
    root.style.setProperty('--omnia-line-height', String(s.lineHeight));
    root.style.setProperty('--omnia-border-width', `${s.borderThickness}px`);
    root.style.setProperty('--omnia-transition-ms', `${s.transitionMs}ms`);
    root.style.setProperty('--omnia-scale', `${s.scalePct / 100}`);

    const shadowVal =
      s.shadowDepth === 'flat'
        ? 'none'
        : s.shadowDepth === 'deep'
          ? '0 22px 54px -14px rgba(15, 23, 42, 0.28)'
          : '0 12px 34px -12px rgba(15, 23, 42, 0.1)';
    root.style.setProperty('--omnia-shadow', shadowVal);

    root.classList.toggle('omnia-dyslexia', s.dyslexiaFont);
    root.classList.toggle('omnia-reduced-transparency', s.reducedTransparency);
    root.classList.toggle('omnia-reading-mode', s.readingMode);
    root.classList.toggle('omnia-tilt-cards', s.card3DTilt);
    root.classList.toggle('omnia-magnetic-buttons', s.magneticButtons);
    root.classList.toggle('omnia-scrollbar-bold', s.scrollbarStyle === 'bold');
    root.classList.toggle('omnia-scrollbar-hidden', s.scrollbarStyle === 'hidden');
    root.classList.toggle('omnia-cursor-crosshair', s.cursorStyle === 'crosshair');
    root.classList.toggle('omnia-cursor-precision', s.cursorStyle === 'precision');

    const glassModes = ['liquid', 'frosted', 'crystal', 'smoked', 'iridescent', 'metallic', 'diffused'] as const;
    for (const gm of glassModes) {
      root.classList.toggle(`omnia-glass-${gm}`, s.glassMaterial === gm);
    }

    const easingMap = {
      'liquid-spring': 'cubic-bezier(0.22, 1.15, 0.36, 1)',
      snappy: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
      editorial: 'cubic-bezier(0.16, 1, 0.3, 1)',
      elastic: 'cubic-bezier(0.34, 1.48, 0.64, 1)',
      minimal: 'ease-out',
    } as const;
    root.style.setProperty('--omnia-easing', easingMap[s.motionProfile || 'liquid-spring']);
    root.style.setProperty('--omnia-motion-intensity', String((s.motionIntensity ?? 85) / 100));
    root.style.scrollBehavior = s.smoothScroll ? 'smooth' : 'auto';

    const cbClasses = ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'] as const;
    for (const c of cbClasses) {
      root.classList.toggle(`omnia-cb-${c}`, s.colorBlindFilter === c);
    }

    // Scoped custom CSS injector
    let styleEl = document.getElementById('omnia-custom-css') as HTMLStyleElement | null;
    if (s.customCssEnabled && s.customCss.trim()) {
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'omnia-custom-css';
        document.head.appendChild(styleEl);
      }
      styleEl.textContent = s.customCss;
    } else if (styleEl) {
      styleEl.textContent = '';
    }
  }, [omnia.studio]);

  // Track recent navigation & sync active tab
  useEffect(() => {
    setOmniaRaw((prev) => {
      const recent = [activeNav, ...prev.recentNavs.filter((n) => n !== activeNav)].slice(0, 10);
      const existingTab = prev.tabs.find((t) => t.nav === activeNav);
      if (existingTab && prev.activeTabId === existingTab.id && prev.recentNavs[0] === activeNav) {
        return prev;
      }
      let tabs = prev.tabs;
      let activeTabId = prev.activeTabId;
      if (existingTab) {
        activeTabId = existingTab.id;
      } else {
        const activeTab = prev.tabs.find((t) => t.id === prev.activeTabId);
        if (activeTab && !activeTab.pinned) {
          tabs = prev.tabs.map((t) =>
            t.id === activeTab.id ? { ...t, nav: activeNav, label: activeNav.replace(/-/g, ' ') } : t
          );
        }
      }
      return { ...prev, recentNavs: recent, tabs, activeTabId };
    });
  }, [activeNav]);

  // Global OMNIA keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod || !e.shiftKey) return;
      const key = e.key.toUpperCase();
      if (key === 'L') {
        e.preventDefault();
        setLauncherOpen((v) => !v);
      } else if (key === 'C') {
        e.preventDefault();
        setControlCentreOpen((v) => !v);
      } else if (key === 'S') {
        e.preventDefault();
        setOmniaState((p) => ({ ...p, splitView: { ...p.splitView, enabled: !p.splitView.enabled } }));
      } else if (key === 'P') {
        e.preventDefault();
        setOmniaState((p) => ({ ...p, pip: { ...p.pip, open: !p.pip.open } }));
      } else if (key === 'R') {
        e.preventDefault();
        setOmniaState((p) => ({ ...p, studio: { ...p.studio, readingMode: !p.studio.readingMode } }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOmniaState]);

  const updateStudio = useCallback(
    (patch: Partial<OmniaStudioConfig>) => {
      setOmniaState((prev) => ({
        ...prev,
        studio: { ...prev.studio, ...patch },
      }), true);
    },
    [setOmniaState]
  );

  const resetStudio = useCallback(() => {
    setOmniaState((prev) => ({ ...prev, studio: DEFAULT_STUDIO_CONFIG }), true);
  }, [setOmniaState]);

  const logActivity = useCallback((action: string, detail: string, module: string) => {
    setOmniaRaw((prev) => ({
      ...prev,
      activityLog: [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          action,
          detail,
          module,
          timestamp: new Date().toISOString(),
        },
        ...prev.activityLog,
      ].slice(0, 80),
    }));
  }, []);

  const executeRuleEffect = useCallback(
    (rule: AutomationRule, outcome: 'executed' | 'dry-run' | 'pending-approval') => {
      const nowIso = new Date().toISOString();
      if (outcome === 'executed') {
        if (rule.action === 'create-notification') {
          mutateWorkspace((ws) => ({
            ...ws,
            notifications: [
              {
                id: `notif-${Date.now()}`,
                title: rule.name,
                detail: rule.actionPayload || 'Triggered by personal automation rule.',
                time: nowIso,
                type: 'system' as const,
                read: false,
              },
              ...ws.notifications,
            ].slice(0, 40),
          }));
        } else if (rule.action === 'create-revision-task') {
          mutateWorkspace((ws) => ({
            ...ws,
            tasks: [
              {
                id: `task-auto-${Date.now()}`,
                title: rule.actionPayload || 'Follow-up Revision Review',
                description: `Auto-generated by rule "${rule.name}"`,
                subject: 'revision',
                chapter: 'Review',
                category: 'Revision',
                priority: 'medium',
                dueDate: toDateKey(new Date(Date.now() + 86400000 * 2)),
                dueTime: '18:00',
                estimatedMinutes: 30,
                actualMinutes: 0,
                checklist: [],
                attachments: [],
                notes: '',
                tags: ['automation'],
                reminderMinutes: 15,
                recurrence: 'none',
                completed: false,
                createdAt: nowIso,
              },
              ...ws.tasks,
            ],
          }));
        } else if (rule.action === 'enable-focus-shield') {
          const mins = Math.max(5, Number(rule.actionPayload) || 25);
          updateBlockerSettings({ strictLockUntil: Date.now() + mins * 60000 });
        } else if (rule.action === 'award-xp') {
          const bonus = Math.max(5, Number(rule.actionPayload) || 25);
          setOmniaRaw((p) => ({ ...p, extraXp: p.extraXp + bonus }));
        }
      }

      setOmniaRaw((prev) => ({
        ...prev,
        automations: prev.automations.map((r) =>
          r.id === rule.id && outcome === 'executed'
            ? { ...r, runCount: r.runCount + 1, lastRunAt: nowIso }
            : r
        ),
        automationLogs: [
          {
            id: `alog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            ruleId: rule.id,
            ruleName: rule.name,
            trigger: rule.trigger,
            outcome,
            detail:
              outcome === 'dry-run'
                ? `Simulated action "${rule.action}" with payload "${rule.actionPayload}"`
                : outcome === 'pending-approval'
                  ? `Paused for user approval before running "${rule.action}"`
                  : `Executed "${rule.action}" (${rule.actionPayload})`,
            timestamp: nowIso,
          },
          ...prev.automationLogs,
        ].slice(0, 60),
      }));
    },
    [mutateWorkspace, updateBlockerSettings]
  );

  const runAutomationRule = useCallback(
    (ruleId: string, dryRun = false) => {
      const rule = omnia.automations.find((r) => r.id === ruleId);
      if (!rule) return;
      executeRuleEffect(rule, dryRun ? 'dry-run' : 'executed');
    },
    [omnia.automations, executeRuleEffect]
  );

  const triggerAutomationsForEvent = useCallback(
    (trigger: AutomationTriggerType, subjectContext?: string) => {
      for (const rule of omnia.automations) {
        if (shouldTriggerAutomation(rule, trigger, subjectContext)) {
          executeRuleEffect(rule, rule.requiresApproval ? 'pending-approval' : 'executed');
        }
      }
    },
    [omnia.automations, executeRuleEffect]
  );

  // Detect new focus sessions / tasks / mistakes cleanly to trigger automations
  const countsRef = useRef({
    focusCount: activeWorkspace.focusSessions.length,
    completedTasks: activeWorkspace.tasks.filter((t) => t.completed).length,
    mistakesCount: activeWorkspace.mistakes.length,
  });

  useEffect(() => {
    const focusCount = activeWorkspace.focusSessions.length;
    const completedTasks = activeWorkspace.tasks.filter((t) => t.completed).length;
    const mistakesCount = activeWorkspace.mistakes.length;

    if (focusCount > countsRef.current.focusCount) {
      const latest = activeWorkspace.focusSessions[focusCount - 1];
      triggerAutomationsForEvent('pomodoro-completed', latest?.subject);
    }
    if (completedTasks > countsRef.current.completedTasks) {
      triggerAutomationsForEvent('task-completed');
    }
    if (mistakesCount > countsRef.current.mistakesCount) {
      const latest = activeWorkspace.mistakes[0];
      triggerAutomationsForEvent('mistake-logged', latest?.subject);
    }

    countsRef.current = { focusCount, completedTasks, mistakesCount };
  }, [
    activeWorkspace.focusSessions,
    activeWorkspace.tasks,
    activeWorkspace.mistakes,
    triggerAutomationsForEvent,
  ]);

  const openInTab = useCallback(
    (nav: NavSection, label: string) => {
      setOmniaRaw((prev) => {
        const existing = prev.tabs.find((t) => t.nav === nav);
        if (existing) {
          return { ...prev, activeTabId: existing.id };
        }
        const newTab: OmniaTabItem = {
          id: `tab-${nav}-${Date.now()}`,
          nav,
          label,
          pinned: true,
        };
        return {
          ...prev,
          tabs: [...prev.tabs.slice(-7), newTab],
          activeTabId: newTab.id,
        };
      });
      setActiveNav(nav);
    },
    [setActiveNav]
  );

  const closeTab = useCallback(
    (tabId: string) => {
      setOmniaRaw((prev) => {
        if (prev.tabs.length <= 1) return prev;
        const remaining = prev.tabs.filter((t) => t.id !== tabId);
        const nextActive =
          prev.activeTabId === tabId ? remaining[remaining.length - 1] : remaining.find((t) => t.id === prev.activeTabId) ?? remaining[0];
        if (nextActive && nextActive.nav !== activeNav) {
          window.setTimeout(() => setActiveNav(nextActive.nav), 0);
        }
        return { ...prev, tabs: remaining, activeTabId: nextActive.id };
      });
    },
    [activeNav, setActiveNav]
  );

  const selectTab = useCallback(
    (tabId: string) => {
      const target = omnia.tabs.find((t) => t.id === tabId);
      if (!target) return;
      setOmniaRaw((prev) => ({ ...prev, activeTabId: tabId }));
      setActiveNav(target.nav);
    },
    [omnia.tabs, setActiveNav]
  );

  const togglePinDock = useCallback((nav: NavSection) => {
    setOmniaRaw((prev) => {
      const exists = prev.pinnedDock.includes(nav);
      return {
        ...prev,
        pinnedDock: exists ? prev.pinnedDock.filter((n) => n !== nav) : [...prev.pinnedDock, nav].slice(0, 12),
      };
    });
  }, []);

  const toggleHubFlag = useCallback((hub: keyof OmniaHubFlags) => {
    setOmniaRaw((prev) => ({
      ...prev,
      enabledHubs: { ...prev.enabledHubs, [hub]: !prev.enabledHubs[hub] },
    }));
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setOmniaRaw((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
  }, []);

  const duplicateActiveWorkspace = useCallback(() => {
    createWorkspace(`${activeWorkspace.name} Copy`);
    logActivity('Workspace Duplicated', `Created copy of "${activeWorkspace.name}"`, 'Workspace');
  }, [activeWorkspace.name, createWorkspace, logActivity]);

  const activateGuestWorkspace = useCallback(() => {
    createWorkspace('Guest Session');
    setOmniaRaw((prev) => ({
      ...prev,
      profile: { ...prev.profile, guestModeActive: true },
    }));
    logActivity('Guest Workspace', 'Started temporary guest workspace', 'Workspace');
  }, [createWorkspace, logActivity]);

  const exportOmniaBundleJSON = useCallback(() => {
    return JSON.stringify(
      {
        cadence: JSON.parse(exportAllDataJSON()),
        omnia,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }, [exportAllDataJSON, omnia]);

  const importOmniaBundleJSON = useCallback(
    (json: string): boolean => {
      try {
        const parsed = JSON.parse(json) as { cadence?: unknown; omnia?: Partial<OmniaState> };
        if (parsed.cadence) {
          importAllDataJSON(JSON.stringify(parsed.cadence));
        }
        if (parsed.omnia) {
          setOmniaRaw((prev) => ({ ...prev, ...parsed.omnia }));
        }
        return Boolean(parsed.cadence || parsed.omnia);
      } catch {
        return false;
      }
    },
    [importAllDataJSON]
  );

  const totalAutomationRuns = useMemo(
    () => omnia.automations.reduce((acc, a) => acc + a.runCount, 0),
    [omnia.automations]
  );

  const gamification = useMemo(
    () =>
      computeGamificationSummary(
        activeWorkspace,
        omnia.extraXp,
        omnia.knowledgeNodes.length,
        totalAutomationRuns
      ),
    [activeWorkspace, omnia.extraXp, omnia.knowledgeNodes.length, totalAutomationRuns]
  );

  const availableXp = Math.max(0, gamification.xp - omnia.spentXp);

  const redeemReward = useCallback(
    (rewardId: string): boolean => {
      const target = omnia.rewards.find((r) => r.id === rewardId);
      if (!target || availableXp < target.costXp) return false;
      setOmniaRaw((prev) => ({
        ...prev,
        spentXp: prev.spentXp + target.costXp,
        rewards: prev.rewards.map((r) =>
          r.id === rewardId ? { ...r, redeemedCount: r.redeemedCount + 1 } : r
        ),
      }));
      logActivity('Reward Redeemed', `${target.title} (-${target.costXp} XP)`, 'Gamification');
      return true;
    },
    [omnia.rewards, availableXp, logActivity]
  );

  const recordSearchQuery = useCallback((q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setOmniaRaw((prev) => ({
      ...prev,
      searchHistory: [trimmed, ...prev.searchHistory.filter((s) => s !== trimmed)].slice(0, 12),
    }));
  }, []);

  const toggleSavedSearch = useCallback((q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setOmniaRaw((prev) => {
      const has = prev.savedSearches.includes(trimmed);
      return {
        ...prev,
        savedSearches: has
          ? prev.savedSearches.filter((s) => s !== trimmed)
          : [trimmed, ...prev.savedSearches].slice(0, 12),
      };
    });
  }, []);

  return (
    <OmniaContext.Provider
      value={{
        omnia,
        setOmniaState,
        updateStudio,
        resetStudio,
        canUndo: undoStack.length > 0,
        canRedo: redoStack.length > 0,
        undoOmnia,
        redoOmnia,
        logActivity,
        launcherOpen,
        setLauncherOpen,
        controlCentreOpen,
        setControlCentreOpen,
        contextMenu,
        setContextMenu,
        openInTab,
        closeTab,
        selectTab,
        togglePinDock,
        toggleHubFlag,
        toggleSidebarCollapsed,
        duplicateActiveWorkspace,
        activateGuestWorkspace,
        exportOmniaBundleJSON,
        importOmniaBundleJSON,
        gamification,
        availableXp,
        runAutomationRule,
        triggerAutomationsForEvent,
        redeemReward,
        recordSearchQuery,
        toggleSavedSearch,
      }}
    >
      {children}
    </OmniaContext.Provider>
  );
};

export function useOmnia(): OmniaContextValue {
  const ctx = useContext(OmniaContext);
  if (!ctx) throw new Error('useOmnia must be used inside OmniaProvider');
  return ctx;
}
