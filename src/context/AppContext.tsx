import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmItem,
  AppSettings,
  BlockedAppItem,
  BlockedSiteItem,
  BlockerSettings,
  BlogArticle,
  CalendarViewMode,
  CategoryId,
  CountdownTimerItem,
  DashboardWidgetConfig,
  ExamItem,
  FocusSessionRecord,
  GoalItem,
  HabitItem,
  JournalEntry,
  MistakeEntry,
  MusicTrack,
  NavSection,
  NoteEntry,
  PlaylistItem,
  SoundMixProfile,
  StopwatchLap,
  StudyEvent,
  SubjectPlanInput,
  TaskItem,
  WorkspaceData,
} from '../types';
import {
  AMBIENT_SOUNDS,
  createSeedWorkspace,
  DEFAULT_SETTINGS,
  MUSIC_TRACKS,
  THEME_PRESETS,
} from '../data/seedData';
import { audioEngine } from '../audio/audioEngine';
import { toDateKey } from '../utils/calendarMath';
import { deleteAttachmentBlob } from '../utils/fileVault';

const STORAGE_KEY = 'cadence_ecosystem_v3';

interface StoredAppState {
  settings: AppSettings;
  workspaces: WorkspaceData[];
  activeWorkspaceId: string;
}

export interface PomodoroState {
  mode: 'focus' | 'short-break' | 'long-break';
  running: boolean;
  plannedMinutes: number;
  remainingSeconds: number;
  endTimestamp: number | null;
  startedAtIso: string | null;
  subject: CategoryId;
  taskTitle: string;
  completedInCycle: number;
}

export interface StopwatchState {
  running: boolean;
  startTimestamp: number | null;
  accumulatedMs: number;
  laps: StopwatchLap[];
}

export interface MusicPlayerState {
  currentTrackId: string | null;
  playing: boolean;
  progressSec: number;
  shuffle: boolean;
  repeat: 'off' | 'all' | 'one';
  queueTrackIds: string[];
  fullscreenOpen: boolean;
}

interface AppContextValue {
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  calendarMode: CalendarViewMode;
  setCalendarMode: (mode: CalendarViewMode) => void;
  selectedDate: string;
  setSelectedDate: (dateKey: string) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  eventModalOpen: boolean;
  editingEvent: StudyEvent | null;
  openNewEventModal: (defaults?: Partial<StudyEvent>) => void;
  openEditEventModal: (ev: StudyEvent) => void;
  closeEventModal: () => void;

  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  workspaces: WorkspaceData[];
  activeWorkspace: WorkspaceData;
  switchWorkspace: (id: string) => void;
  createWorkspace: (name: string) => void;
  mutateWorkspace: (updater: (ws: WorkspaceData) => WorkspaceData) => void;

  // CRUD shortcuts
  upsertEvent: (ev: StudyEvent) => void;
  deleteEvent: (id: string) => void;
  duplicateEvent: (ev: StudyEvent) => void;
  upsertTask: (task: TaskItem) => void;
  deleteTask: (id: string) => void;
  upsertNote: (note: NoteEntry) => void;
  deleteNote: (id: string) => void;
  upsertJournal: (entry: JournalEntry) => void;
  upsertExam: (exam: ExamItem) => void;
  deleteExam: (id: string) => void;
  upsertGoal: (goal: GoalItem) => void;
  deleteGoal: (id: string) => void;
  upsertHabit: (habit: HabitItem) => void;
  deleteHabit: (id: string) => void;
  toggleHabitDate: (habitId: string, dateKey: string) => void;
  upsertMistake: (entry: MistakeEntry) => void;
  deleteMistake: (id: string) => void;
  addBlockedSite: (site: BlockedSiteItem) => void;
  toggleBlockedSite: (id: string) => void;
  deleteBlockedSite: (id: string) => void;
  addBlockedApp: (app: BlockedAppItem) => void;
  toggleBlockedApp: (id: string) => void;
  deleteBlockedApp: (id: string) => void;
  updateBlockerSettings: (patch: Partial<BlockerSettings>) => void;
  updateSubjectPlans: (plans: SubjectPlanInput[]) => void;
  reorderWidgets: (widgets: DashboardWidgetConfig[]) => void;

  // Timers
  pomodoro: PomodoroState;
  setPomodoroConfig: (patch: Partial<PomodoroState>) => void;
  startPomodoro: () => void;
  pausePomodoro: () => void;
  resetPomodoro: () => void;
  skipPomodoro: () => void;
  stopAndLogPomodoro: () => void;

  stopwatch: StopwatchState;
  stopwatchElapsedMs: number;
  startStopwatch: () => void;
  pauseStopwatch: () => void;
  resetStopwatch: () => void;
  lapStopwatch: () => void;

  addCountdown: (label: string, minutes: number) => void;
  toggleCountdown: (id: string) => void;
  resetCountdown: (id: string) => void;
  deleteCountdown: (id: string) => void;

  upsertAlarm: (alarm: AlarmItem) => void;
  deleteAlarm: (id: string) => void;
  firingAlarm: AlarmItem | null;
  dismissAlarm: () => void;
  snoozeAlarm: (minutes?: number) => void;

  // Audio
  ambientLevels: Record<string, number>;
  ambientVolume: number;
  setAmbientVolume: (v: number) => void;
  setSoundLevel: (soundId: string, level: number) => void;
  applySoundProfile: (profile: SoundMixProfile) => void;
  saveCustomSoundProfile: (name: string, description: string) => void;
  stopAllAmbientSounds: () => void;
  ambientSleepMinutes: number | null;
  setAmbientSleepTimer: (mins: number | null) => void;

  musicState: MusicPlayerState;
  musicVolume: number;
  setMusicVolume: (v: number) => void;
  playTrack: (track: MusicTrack, queueIds?: string[]) => void;
  toggleMusicPlayPause: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setMusicFullscreen: (open: boolean) => void;
  createPlaylist: (name: string, description: string) => void;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  toggleFavoriteTrack: (trackId: string) => void;
  toggleFavoriteSound: (soundId: string) => void;

  // Blog & Export
  toggleBookmarkArticle: (id: string) => void;
  markArticleProgress: (id: string, progress: number) => void;
  addPersonalArticle: (article: BlogArticle) => void;
  exportAllDataJSON: () => string;
  importAllDataJSON: (json: string) => boolean;
  resetWorkspaceData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialState(): StoredAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredAppState;
      if (parsed && parsed.workspaces?.length > 0) {
        const cleanTemplate = createSeedWorkspace('ws-template', 'Template');
        return {
          settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
          workspaces: parsed.workspaces.map((ws) => ({
            ...cleanTemplate,
            ...ws,
            mistakes: ws.mistakes ?? [],
            blockedSites: ws.blockedSites ?? [],
            blockedApps: ws.blockedApps ?? [],
            blockerSettings: ws.blockerSettings ?? cleanTemplate.blockerSettings,
          })),
          activeWorkspaceId: parsed.activeWorkspaceId || parsed.workspaces[0].id,
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }
  const academic = createSeedWorkspace('ws-academic', 'Academic Workspace');
  return {
    settings: DEFAULT_SETTINGS,
    workspaces: [academic],
    activeWorkspaceId: academic.id,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);
  const [settings, setSettings] = useState<AppSettings>(initial.settings);
  const [workspaces, setWorkspaces] = useState<WorkspaceData[]>(initial.workspaces);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(initial.activeWorkspaceId);

  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [calendarMode, setCalendarMode] = useState<CalendarViewMode>(initial.settings.defaultCalendarView);
  const [selectedDate, setSelectedDate] = useState<string>(toDateKey(new Date()));
  const [commandOpen, setCommandOpen] = useState(false);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<StudyEvent | null>(null);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0],
    [workspaces, activeWorkspaceId]
  );

  // Persist state to localStorage
  useEffect(() => {
    try {
      const payload: StoredAppState = {
        settings,
        workspaces,
        activeWorkspaceId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota
    }
  }, [settings, workspaces, activeWorkspaceId]);

  // Apply Theme + White/Dark/Theme Mode + Transparency + Typography CSS vars
  useEffect(() => {
    const root = document.documentElement;
    const preset = THEME_PRESETS.find((t) => t.id === settings.themeId) ?? THEME_PRESETS[0];
    const choice = settings.colorModeChoice ?? 'white';
    const alpha = Math.max(0.4, Math.min(1, settings.transparency / 100));

    let isDark = false;
    if (choice === 'dark') {
      isDark = true;
    } else if (choice === 'white') {
      isDark = false;
    } else {
      isDark = preset.mode === 'dark';
      if (settings.themeId === 'custom') {
        isDark = settings.colorMode === 'dark';
      } else if (settings.colorMode === 'auto') {
        isDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? isDark;
      }
    }

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    root.classList.toggle('reduced-motion', settings.reducedMotion || !settings.animationsEnabled);
    root.classList.toggle('high-contrast', settings.highContrast);

    const hexToRgba = (hex: string, a: number) => {
      const clean = hex.replace('#', '');
      if (clean.length !== 6) return `rgba(255, 255, 255, ${a})`;
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    };

    if (choice === 'white') {
      root.style.setProperty('--cadence-bg', '#f8fafc');
      root.style.setProperty('--cadence-surface', `rgba(255, 255, 255, ${alpha})`);
      root.style.setProperty('--cadence-surface-solid', '#ffffff');
      root.style.setProperty('--cadence-surface-muted', 'rgba(241, 245, 249, 0.72)');
      root.style.setProperty('--cadence-border', 'rgba(15, 23, 42, 0.09)');
      root.style.setProperty('--cadence-text', '#0f172a');
      root.style.setProperty('--cadence-text-muted', '#475569');
      root.style.setProperty('--cadence-accent', '#2563eb');
      root.style.setProperty('--cadence-accent-fg', '#ffffff');
    } else if (choice === 'dark') {
      root.style.setProperty('--cadence-bg', '#070b14');
      root.style.setProperty('--cadence-surface', `rgba(15, 23, 42, ${alpha})`);
      root.style.setProperty('--cadence-surface-solid', '#0f172a');
      root.style.setProperty('--cadence-surface-muted', 'rgba(30, 41, 59, 0.68)');
      root.style.setProperty('--cadence-border', 'rgba(248, 250, 252, 0.11)');
      root.style.setProperty('--cadence-text', '#f1f5f9');
      root.style.setProperty('--cadence-text-muted', '#94a3b8');
      root.style.setProperty('--cadence-accent', '#60a5fa');
      root.style.setProperty('--cadence-accent-fg', '#070b14');
    } else if (settings.themeId === 'custom') {
      root.style.setProperty('--cadence-bg', settings.customTheme.bg);
      root.style.setProperty('--cadence-surface', hexToRgba(settings.customTheme.surface, alpha));
      root.style.setProperty('--cadence-surface-solid', settings.customTheme.surface);
      root.style.setProperty('--cadence-surface-muted', hexToRgba(settings.customTheme.surface, Math.max(0.35, alpha - 0.15)));
      root.style.setProperty('--cadence-border', isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.1)');
      root.style.setProperty('--cadence-text', settings.customTheme.text);
      root.style.setProperty('--cadence-text-muted', isDark ? '#94a3b8' : '#475569');
      root.style.setProperty('--cadence-accent', settings.customTheme.accent);
      root.style.setProperty('--cadence-accent-fg', '#ffffff');
    } else {
      root.style.setProperty('--cadence-bg', preset.bg);
      root.style.setProperty('--cadence-surface', hexToRgba(preset.surfaceSolid, alpha));
      root.style.setProperty('--cadence-surface-solid', preset.surfaceSolid);
      root.style.setProperty('--cadence-surface-muted', preset.surfaceMuted);
      root.style.setProperty('--cadence-border', preset.border);
      root.style.setProperty('--cadence-text', preset.text);
      root.style.setProperty('--cadence-text-muted', preset.textMuted);
      root.style.setProperty('--cadence-accent', preset.accent);
      root.style.setProperty('--cadence-accent-fg', preset.accentFg);
    }

    root.style.setProperty('--cadence-blur', `${settings.blurIntensity}px`);
    root.style.setProperty('--cadence-radius', `${settings.borderRadius}px`);
    root.style.setProperty('--cadence-font-size', `${settings.fontSize}px`);
    root.style.setProperty('--cadence-surface-alpha', String(alpha));

    const fontMap: Record<AppSettings['fontFamily'], string> = {
      arial: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
      'dm-sans': '"DM Sans", system-ui, sans-serif',
      'plus-jakarta': '"Plus Jakarta Sans", system-ui, sans-serif',
      fraunces: '"Fraunces", Georgia, serif',
      'jetbrains-mono': '"JetBrains Mono", ui-monospace, monospace',
    };
    const chosenFont = fontMap[settings.fontFamily] ?? fontMap.arial;
    root.style.setProperty('--cadence-font-body', chosenFont);
    root.style.setProperty(
      '--cadence-font-display',
      settings.fontFamily === 'arial'
        ? fontMap.arial
        : settings.fontFamily === 'fraunces'
          ? fontMap.fraunces
          : '"Plus Jakarta Sans", Arial, system-ui, sans-serif'
    );
  }, [settings]);

  // Global keyboard shortcuts (Cmd/Ctrl+K)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const mutateWorkspace = (updater: (ws: WorkspaceData) => WorkspaceData) => {
    setWorkspaces((prev) =>
      prev.map((w) => (w.id === activeWorkspace.id ? updater(w) : w))
    );
  };

  const switchWorkspace = (id: string) => setActiveWorkspaceId(id);

  const createWorkspace = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const id = `ws-${Date.now()}`;
    const ws = createSeedWorkspace(id, trimmed);
    setWorkspaces((prev) => [...prev, ws]);
    setActiveWorkspaceId(id);
  };

  // Event modal & CRUD
  const openNewEventModal = (defaults?: Partial<StudyEvent>) => {
    const base: StudyEvent = {
      id: `ev-${Date.now()}`,
      title: '',
      description: '',
      category: 'mathematics',
      calendarScope: 'academic',
      date: selectedDate,
      startTime: '09:00',
      endTime: '10:00',
      priority: 'medium',
      recurrence: 'none',
      reminderMinutes: settings.defaultReminderMinutes,
      completed: false,
      location: '',
      link: '',
      notes: '',
      subtasks: [],
      attachments: [],
      createdAt: new Date().toISOString(),
      ...defaults,
    };
    setEditingEvent(base);
    setEventModalOpen(true);
  };

  const openEditEventModal = (ev: StudyEvent) => {
    setEditingEvent(ev);
    setEventModalOpen(true);
  };

  const closeEventModal = () => {
    setEventModalOpen(false);
    setEditingEvent(null);
  };

  const upsertEvent = (ev: StudyEvent) => {
    mutateWorkspace((ws) => {
      const exists = ws.events.some((e) => e.id === ev.id);
      return {
        ...ws,
        events: exists ? ws.events.map((e) => (e.id === ev.id ? ev : e)) : [...ws.events, ev],
      };
    });
  };

  const deleteEvent = (id: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      events: ws.events.filter((e) => e.id !== id),
    }));
  };

  const duplicateEvent = (ev: StudyEvent) => {
    const copy: StudyEvent = {
      ...ev,
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${ev.title} (Copy)`,
      createdAt: new Date().toISOString(),
    };
    upsertEvent(copy);
  };

  const upsertTask = (task: TaskItem) => {
    mutateWorkspace((ws) => {
      const exists = ws.tasks.some((t) => t.id === task.id);
      return {
        ...ws,
        tasks: exists ? ws.tasks.map((t) => (t.id === task.id ? task : t)) : [task, ...ws.tasks],
      };
    });
  };

  const deleteTask = (id: string) => {
    mutateWorkspace((ws) => ({ ...ws, tasks: ws.tasks.filter((t) => t.id !== id) }));
  };

  const upsertNote = (note: NoteEntry) => {
    mutateWorkspace((ws) => {
      const exists = ws.notes.some((n) => n.id === note.id);
      return {
        ...ws,
        notes: exists ? ws.notes.map((n) => (n.id === note.id ? note : n)) : [note, ...ws.notes],
      };
    });
  };

  const deleteNote = (id: string) => {
    const target = activeWorkspace.notes.find((n) => n.id === id);
    target?.attachments?.forEach((att) => {
      void deleteAttachmentBlob(att.id);
    });
    mutateWorkspace((ws) => ({ ...ws, notes: ws.notes.filter((n) => n.id !== id) }));
  };

  const upsertJournal = (entry: JournalEntry) => {
    mutateWorkspace((ws) => {
      const exists = ws.journals.some((j) => j.id === entry.id);
      return {
        ...ws,
        journals: exists ? ws.journals.map((j) => (j.id === entry.id ? entry : j)) : [entry, ...ws.journals],
      };
    });
  };

  const upsertExam = (exam: ExamItem) => {
    mutateWorkspace((ws) => {
      const exists = ws.exams.some((e) => e.id === exam.id);
      return {
        ...ws,
        exams: exists ? ws.exams.map((e) => (e.id === exam.id ? exam : e)) : [...ws.exams, exam],
      };
    });
  };

  const deleteExam = (id: string) => {
    mutateWorkspace((ws) => ({ ...ws, exams: ws.exams.filter((e) => e.id !== id) }));
  };

  const upsertGoal = (goal: GoalItem) => {
    mutateWorkspace((ws) => {
      const exists = ws.goals.some((g) => g.id === goal.id);
      return {
        ...ws,
        goals: exists ? ws.goals.map((g) => (g.id === goal.id ? goal : g)) : [...ws.goals, goal],
      };
    });
  };

  const deleteGoal = (id: string) => {
    mutateWorkspace((ws) => ({ ...ws, goals: ws.goals.filter((g) => g.id !== id) }));
  };

  const upsertHabit = (habit: HabitItem) => {
    mutateWorkspace((ws) => {
      const exists = ws.habits.some((h) => h.id === habit.id);
      return {
        ...ws,
        habits: exists ? ws.habits.map((h) => (h.id === habit.id ? habit : h)) : [...ws.habits, habit],
      };
    });
  };

  const deleteHabit = (id: string) => {
    mutateWorkspace((ws) => ({ ...ws, habits: ws.habits.filter((h) => h.id !== id) }));
  };

  const toggleHabitDate = (habitId: string, dateKey: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      habits: ws.habits.map((h) => {
        if (h.id !== habitId) return h;
        const has = h.completedDates.includes(dateKey);
        return {
          ...h,
          completedDates: has
            ? h.completedDates.filter((d) => d !== dateKey)
            : [...h.completedDates, dateKey].sort(),
        };
      }),
    }));
  };

  const upsertMistake = (entry: MistakeEntry) => {
    mutateWorkspace((ws) => {
      const exists = ws.mistakes.some((m) => m.id === entry.id);
      return {
        ...ws,
        mistakes: exists ? ws.mistakes.map((m) => (m.id === entry.id ? entry : m)) : [entry, ...ws.mistakes],
      };
    });
  };

  const deleteMistake = (id: string) => {
    const target = activeWorkspace.mistakes.find((m) => m.id === id);
    target?.attachments?.forEach((att) => {
      void deleteAttachmentBlob(att.id);
    });
    mutateWorkspace((ws) => ({
      ...ws,
      mistakes: ws.mistakes.filter((m) => m.id !== id),
    }));
  };

  const addBlockedSite = (site: BlockedSiteItem) => {
    mutateWorkspace((ws) => {
      if (ws.blockedSites.some((s) => s.domain === site.domain)) return ws;
      return { ...ws, blockedSites: [site, ...ws.blockedSites] };
    });
  };

  const toggleBlockedSite = (id: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      blockedSites: ws.blockedSites.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    }));
  };

  const deleteBlockedSite = (id: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      blockedSites: ws.blockedSites.filter((s) => s.id !== id),
    }));
  };

  const addBlockedApp = (app: BlockedAppItem) => {
    mutateWorkspace((ws) => {
      if (ws.blockedApps.some((a) => a.name.toLowerCase() === app.name.toLowerCase())) return ws;
      return { ...ws, blockedApps: [app, ...ws.blockedApps] };
    });
  };

  const toggleBlockedApp = (id: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      blockedApps: ws.blockedApps.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
    }));
  };

  const deleteBlockedApp = (id: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      blockedApps: ws.blockedApps.filter((a) => a.id !== id),
    }));
  };

  const updateBlockerSettings = (patch: Partial<BlockerSettings>) => {
    mutateWorkspace((ws) => ({
      ...ws,
      blockerSettings: { ...ws.blockerSettings, ...patch },
    }));
  };

  const updateSubjectPlans = (plans: SubjectPlanInput[]) => {
    mutateWorkspace((ws) => ({ ...ws, subjectPlans: plans }));
  };

  const reorderWidgets = (widgets: DashboardWidgetConfig[]) => {
    mutateWorkspace((ws) => ({ ...ws, widgets }));
  };

  // POMODORO TIMER (Timestamp-accurate across tabs/views)
  const [pomodoro, setPomodoro] = useState<PomodoroState>({
    mode: 'focus',
    running: false,
    plannedMinutes: settings.pomodoroFocusMinutes,
    remainingSeconds: settings.pomodoroFocusMinutes * 60,
    endTimestamp: null,
    startedAtIso: null,
    subject: 'mathematics',
    taskTitle: 'Focused Study Block',
    completedInCycle: 0,
  });

  const recordFocusSession = (
    mode: PomodoroState['mode'],
    plannedMinutes: number,
    actualMinutes: number,
    completed: boolean,
    interrupted: boolean,
    startedAtIso: string | null,
    subject: CategoryId,
    taskTitle: string
  ) => {
    if (actualMinutes <= 0) return;
    const now = new Date();
    const rec: FocusSessionRecord = {
      id: `fs-${Date.now()}`,
      subject,
      taskTitle: taskTitle || 'Study Session',
      mode,
      plannedMinutes,
      actualMinutes,
      completed,
      interrupted,
      startedAt: startedAtIso ?? now.toISOString(),
      endedAt: now.toISOString(),
      date: toDateKey(now),
    };
    mutateWorkspace((ws) => ({
      ...ws,
      focusSessions: [...ws.focusSessions, rec],
    }));
  };

  useEffect(() => {
    if (!pomodoro.running || !pomodoro.endTimestamp) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((pomodoro.endTimestamp! - Date.now()) / 1000));
      if (left <= 0) {
        if (settings.pomodoroSoundEnabled && !settings.doNotDisturb) {
          audioEngine.playNotificationChime('chime');
        }
        recordFocusSession(
          pomodoro.mode,
          pomodoro.plannedMinutes,
          pomodoro.plannedMinutes,
          true,
          false,
          pomodoro.startedAtIso,
          pomodoro.subject,
          pomodoro.taskTitle
        );

        const nextCompleted =
          pomodoro.mode === 'focus' ? pomodoro.completedInCycle + 1 : pomodoro.completedInCycle;
        const nextMode: PomodoroState['mode'] =
          pomodoro.mode === 'focus'
            ? nextCompleted % settings.pomodoroSessionsBeforeLongBreak === 0
              ? 'long-break'
              : 'short-break'
            : 'focus';
        const nextMins =
          nextMode === 'focus'
            ? settings.pomodoroFocusMinutes
            : nextMode === 'short-break'
              ? settings.pomodoroShortBreakMinutes
              : settings.pomodoroLongBreakMinutes;

        setPomodoro((prev) => ({
          ...prev,
          mode: nextMode,
          plannedMinutes: nextMins,
          remainingSeconds: nextMins * 60,
          running: settings.pomodoroAutoTransition,
          endTimestamp: settings.pomodoroAutoTransition ? Date.now() + nextMins * 60000 : null,
          startedAtIso: settings.pomodoroAutoTransition ? new Date().toISOString() : null,
          completedInCycle: nextCompleted,
        }));
      } else {
        setPomodoro((prev) => ({ ...prev, remainingSeconds: left }));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [pomodoro.running, pomodoro.endTimestamp, pomodoro.mode, pomodoro.plannedMinutes, pomodoro.subject, pomodoro.taskTitle, pomodoro.completedInCycle, pomodoro.startedAtIso, settings]);

  const setPomodoroConfig = (patch: Partial<PomodoroState>) => {
    setPomodoro((prev) => {
      const next = { ...prev, ...patch };
      if (!next.running && patch.plannedMinutes !== undefined) {
        next.remainingSeconds = patch.plannedMinutes * 60;
      }
      return next;
    });
  };

  const startPomodoro = () => {
    setPomodoro((prev) => ({
      ...prev,
      running: true,
      endTimestamp: Date.now() + prev.remainingSeconds * 1000,
      startedAtIso: prev.startedAtIso ?? new Date().toISOString(),
    }));
  };

  const pausePomodoro = () => {
    setPomodoro((prev) => {
      const left = prev.endTimestamp
        ? Math.max(0, Math.ceil((prev.endTimestamp - Date.now()) / 1000))
        : prev.remainingSeconds;
      return { ...prev, running: false, endTimestamp: null, remainingSeconds: left };
    });
  };

  const resetPomodoro = () => {
    setPomodoro((prev) => ({
      ...prev,
      running: false,
      endTimestamp: null,
      startedAtIso: null,
      remainingSeconds: prev.plannedMinutes * 60,
    }));
  };

  const skipPomodoro = () => {
    const nextMode: PomodoroState['mode'] = pomodoro.mode === 'focus' ? 'short-break' : 'focus';
    const mins =
      nextMode === 'focus' ? settings.pomodoroFocusMinutes : settings.pomodoroShortBreakMinutes;
    setPomodoro((prev) => ({
      ...prev,
      mode: nextMode,
      running: false,
      endTimestamp: null,
      startedAtIso: null,
      plannedMinutes: mins,
      remainingSeconds: mins * 60,
    }));
  };

  const stopAndLogPomodoro = () => {
    const elapsedSec = pomodoro.plannedMinutes * 60 - pomodoro.remainingSeconds;
    const elapsedMins = Math.max(1, Math.round(elapsedSec / 60));
    if (elapsedSec >= 10) {
      recordFocusSession(
        pomodoro.mode,
        pomodoro.plannedMinutes,
        elapsedMins,
        false,
        true,
        pomodoro.startedAtIso,
        pomodoro.subject,
        pomodoro.taskTitle
      );
    }
    resetPomodoro();
  };

  // STOPWATCH
  const [stopwatch, setStopwatch] = useState<StopwatchState>({
    running: false,
    startTimestamp: null,
    accumulatedMs: 0,
    laps: [],
  });
  const [stopwatchElapsedMs, setStopwatchElapsedMs] = useState(0);

  useEffect(() => {
    if (!stopwatch.running || !stopwatch.startTimestamp) {
      setStopwatchElapsedMs(stopwatch.accumulatedMs);
      return;
    }
    const id = window.setInterval(() => {
      setStopwatchElapsedMs(stopwatch.accumulatedMs + (Date.now() - stopwatch.startTimestamp!));
    }, 40);
    return () => window.clearInterval(id);
  }, [stopwatch.running, stopwatch.startTimestamp, stopwatch.accumulatedMs]);

  const startStopwatch = () => {
    if (stopwatch.running) return;
    setStopwatch((prev) => ({ ...prev, running: true, startTimestamp: Date.now() }));
  };

  const pauseStopwatch = () => {
    if (!stopwatch.running || !stopwatch.startTimestamp) return;
    const total = stopwatch.accumulatedMs + (Date.now() - stopwatch.startTimestamp);
    setStopwatch((prev) => ({
      ...prev,
      running: false,
      startTimestamp: null,
      accumulatedMs: total,
    }));
    setStopwatchElapsedMs(total);
  };

  const resetStopwatch = () => {
    setStopwatch({ running: false, startTimestamp: null, accumulatedMs: 0, laps: [] });
    setStopwatchElapsedMs(0);
  };

  const lapStopwatch = () => {
    const currentTotal =
      stopwatch.running && stopwatch.startTimestamp
        ? stopwatch.accumulatedMs + (Date.now() - stopwatch.startTimestamp)
        : stopwatch.accumulatedMs;
    const prevTotal = stopwatch.laps.length > 0 ? stopwatch.laps[stopwatch.laps.length - 1].totalMs : 0;
    const lap: StopwatchLap = {
      id: `lap-${Date.now()}`,
      index: stopwatch.laps.length + 1,
      splitMs: Math.max(0, currentTotal - prevTotal),
      totalMs: currentTotal,
    };
    setStopwatch((prev) => ({ ...prev, laps: [...prev.laps, lap] }));
  };

  // COUNTDOWNS & ALARMS
  useEffect(() => {
    const hasRunning = activeWorkspace.countdowns.some((c) => c.running && c.endTimestamp);
    if (!hasRunning) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      let dinged = false;
      mutateWorkspace((ws) => ({
        ...ws,
        countdowns: ws.countdowns.map((cd) => {
          if (!cd.running || !cd.endTimestamp) return cd;
          const left = Math.max(0, Math.ceil((cd.endTimestamp - now) / 1000));
          if (left <= 0) {
            dinged = true;
            return { ...cd, running: false, endTimestamp: null, remainingSeconds: 0 };
          }
          return { ...cd, remainingSeconds: left };
        }),
      }));
      if (dinged && settings.soundNotifications && !settings.doNotDisturb) {
        audioEngine.playNotificationChime('bell');
      }
    }, 400);
    return () => window.clearInterval(id);
  }, [activeWorkspace.countdowns, settings.doNotDisturb, settings.soundNotifications]);

  const addCountdown = (label: string, minutes: number) => {
    const secs = Math.max(10, Math.round(minutes * 60));
    const item: CountdownTimerItem = {
      id: `cd-${Date.now()}`,
      label: label || `${minutes}-Min Timer`,
      durationSeconds: secs,
      remainingSeconds: secs,
      running: false,
      endTimestamp: null,
    };
    mutateWorkspace((ws) => ({ ...ws, countdowns: [...ws.countdowns, item] }));
  };

  const toggleCountdown = (id: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      countdowns: ws.countdowns.map((c) => {
        if (c.id !== id) return c;
        if (c.running) {
          const left = c.endTimestamp
            ? Math.max(0, Math.ceil((c.endTimestamp - Date.now()) / 1000))
            : c.remainingSeconds;
          return { ...c, running: false, endTimestamp: null, remainingSeconds: left };
        }
        const rem = c.remainingSeconds <= 0 ? c.durationSeconds : c.remainingSeconds;
        return { ...c, running: true, remainingSeconds: rem, endTimestamp: Date.now() + rem * 1000 };
      }),
    }));
  };

  const resetCountdown = (id: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      countdowns: ws.countdowns.map((c) =>
        c.id === id ? { ...c, running: false, endTimestamp: null, remainingSeconds: c.durationSeconds } : c
      ),
    }));
  };

  const deleteCountdown = (id: string) => {
    mutateWorkspace((ws) => ({ ...ws, countdowns: ws.countdowns.filter((c) => c.id !== id) }));
  };

  const [firingAlarm, setFiringAlarm] = useState<AlarmItem | null>(null);
  const lastTriggeredMinuteRef = useRef<string>('');

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dow = now.getDay();
      const minuteStamp = `${toDateKey(now)}_${hhmm}`;
      if (lastTriggeredMinuteRef.current === minuteStamp) return;

      for (const alarm of activeWorkspace.alarms) {
        if (!alarm.enabled) continue;
        const snoozeHit = alarm.snoozedUntil && Date.now() >= alarm.snoozedUntil;
        const timeHit = alarm.time === hhmm && (alarm.days.length === 0 || alarm.days.includes(dow));
        if (timeHit || snoozeHit) {
          lastTriggeredMinuteRef.current = minuteStamp;
          setFiringAlarm(alarm);
          if (!settings.doNotDisturb) {
            audioEngine.playNotificationChime(alarm.soundType);
          }
          break;
        }
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, [activeWorkspace.alarms, settings.doNotDisturb]);

  const upsertAlarm = (alarm: AlarmItem) => {
    mutateWorkspace((ws) => {
      const exists = ws.alarms.some((a) => a.id === alarm.id);
      return {
        ...ws,
        alarms: exists ? ws.alarms.map((a) => (a.id === alarm.id ? alarm : a)) : [...ws.alarms, alarm],
      };
    });
  };

  const deleteAlarm = (id: string) => {
    mutateWorkspace((ws) => ({ ...ws, alarms: ws.alarms.filter((a) => a.id !== id) }));
  };

  const dismissAlarm = () => setFiringAlarm(null);
  const snoozeAlarm = (minutes = 5) => {
    if (!firingAlarm) return;
    upsertAlarm({ ...firingAlarm, snoozedUntil: Date.now() + minutes * 60000 });
    setFiringAlarm(null);
  };

  // AUDIO: AMBIENT SOUNDS & MIXER
  const [ambientLevels, setAmbientLevels] = useState<Record<string, number>>({});
  const [ambientVolume, setAmbientVolumeState] = useState<number>(settings.defaultAmbientVolume);
  const [ambientSleepMinutes, setAmbientSleepMinutes] = useState<number | null>(null);
  const sleepTimeoutRef = useRef<number | null>(null);

  const setAmbientVolume = (v: number) => {
    const clamped = Math.max(0, Math.min(100, v));
    setAmbientVolumeState(clamped);
    audioEngine.setAmbientMasterVolume(clamped / 100);
  };

  const setSoundLevel = (soundId: string, level: number) => {
    setAmbientLevels((prev) => {
      const next = { ...prev, [soundId]: Math.max(0, Math.min(100, level)) };
      if (next[soundId] === 0) delete next[soundId];
      audioEngine.syncAmbientMix(next, AMBIENT_SOUNDS);
      return next;
    });
    if (level > 0) {
      mutateWorkspace((ws) => ({
        ...ws,
        recentSounds: [soundId, ...ws.recentSounds.filter((id) => id !== soundId)].slice(0, 12),
      }));
    }
  };

  const applySoundProfile = (profile: SoundMixProfile) => {
    setAmbientLevels({ ...profile.levels });
    audioEngine.syncAmbientMix(profile.levels, AMBIENT_SOUNDS);
  };

  const saveCustomSoundProfile = (name: string, description: string) => {
    const active = Object.fromEntries(Object.entries(ambientLevels).filter(([, v]) => v > 0));
    if (Object.keys(active).length === 0) return;
    const profile: SoundMixProfile = {
      id: `mix-${Date.now()}`,
      name: name.trim() || 'Custom Focus Mix',
      description: description.trim() || 'Saved ambient sound blend',
      levels: active,
      isPreset: false,
    };
    mutateWorkspace((ws) => ({
      ...ws,
      soundProfiles: [profile, ...ws.soundProfiles],
    }));
  };

  const stopAllAmbientSounds = () => {
    setAmbientLevels({});
    audioEngine.stopAllAmbient();
  };

  const setAmbientSleepTimer = (mins: number | null) => {
    if (sleepTimeoutRef.current !== null) {
      window.clearTimeout(sleepTimeoutRef.current);
      sleepTimeoutRef.current = null;
    }
    setAmbientSleepMinutes(mins);
    if (mins && mins > 0) {
      sleepTimeoutRef.current = window.setTimeout(() => {
        stopAllAmbientSounds();
        audioEngine.pauseMusic();
        setMusicState((prev) => ({ ...prev, playing: false }));
        setAmbientSleepMinutes(null);
      }, mins * 60000);
    }
  };

  // AUDIO: MUSIC PLAYER
  const [musicVolume, setMusicVolumeState] = useState<number>(settings.defaultMusicVolume);
  const [musicState, setMusicState] = useState<MusicPlayerState>({
    currentTrackId: MUSIC_TRACKS[0].id,
    playing: false,
    progressSec: 0,
    shuffle: false,
    repeat: 'all',
    queueTrackIds: MUSIC_TRACKS.map((t) => t.id),
    fullscreenOpen: false,
  });

  const setMusicVolume = (v: number) => {
    const clamped = Math.max(0, Math.min(100, v));
    setMusicVolumeState(clamped);
    audioEngine.setMusicMasterVolume(clamped / 100);
  };

  const playTrack = (track: MusicTrack, queueIds?: string[]) => {
    const queue = queueIds && queueIds.length > 0 ? queueIds : musicState.queueTrackIds;
    setMusicState((prev) => ({
      ...prev,
      currentTrackId: track.id,
      playing: true,
      progressSec: 0,
      queueTrackIds: queue,
    }));
    mutateWorkspace((ws) => ({
      ...ws,
      recentTracks: [track.id, ...ws.recentTracks.filter((id) => id !== track.id)].slice(0, 15),
    }));
    audioEngine.playMusicTrack(
      track,
      0,
      (sec) => setMusicState((prev) => ({ ...prev, progressSec: sec })),
      () => handleTrackEnded(track.id, queue)
    );
  };

  const handleTrackEnded = (endedId: string, queue: string[]) => {
    setMusicState((prev) => {
      if (prev.repeat === 'one') {
        const t = MUSIC_TRACKS.find((x) => x.id === endedId);
        if (t) {
          audioEngine.playMusicTrack(
            t,
            0,
            (sec) => setMusicState((p) => ({ ...p, progressSec: sec })),
            () => handleTrackEnded(t.id, prev.queueTrackIds)
          );
        }
        return { ...prev, progressSec: 0, playing: true };
      }
      const list = prev.queueTrackIds.length > 0 ? prev.queueTrackIds : queue;
      const idx = list.indexOf(endedId);
      let nextIdx = idx + 1;
      if (prev.shuffle && list.length > 1) {
        nextIdx = Math.floor(Math.random() * list.length);
      } else if (nextIdx >= list.length) {
        if (prev.repeat === 'off') {
          audioEngine.stopMusic();
          return { ...prev, playing: false, progressSec: 0 };
        }
        nextIdx = 0;
      }
      const nextTrackObj = MUSIC_TRACKS.find((x) => x.id === list[nextIdx]) ?? MUSIC_TRACKS[0];
      audioEngine.playMusicTrack(
        nextTrackObj,
        0,
        (sec) => setMusicState((p) => ({ ...p, progressSec: sec })),
        () => handleTrackEnded(nextTrackObj.id, list)
      );
      return { ...prev, currentTrackId: nextTrackObj.id, progressSec: 0, playing: true };
    });
  };

  const toggleMusicPlayPause = () => {
    const track =
      MUSIC_TRACKS.find((t) => t.id === musicState.currentTrackId) ?? MUSIC_TRACKS[0];
    if (musicState.playing) {
      audioEngine.pauseMusic();
      setMusicState((prev) => ({ ...prev, playing: false }));
    } else {
      setMusicState((prev) => ({ ...prev, playing: true }));
      audioEngine.playMusicTrack(
        track,
        musicState.progressSec,
        (sec) => setMusicState((prev) => ({ ...prev, progressSec: sec })),
        () => handleTrackEnded(track.id, musicState.queueTrackIds)
      );
    }
  };

  const nextTrack = () => {
    const list = musicState.queueTrackIds.length > 0 ? musicState.queueTrackIds : MUSIC_TRACKS.map((t) => t.id);
    const idx = list.indexOf(musicState.currentTrackId ?? '');
    const nextIdx = musicState.shuffle
      ? Math.floor(Math.random() * list.length)
      : (idx + 1) % list.length;
    const t = MUSIC_TRACKS.find((x) => x.id === list[nextIdx]) ?? MUSIC_TRACKS[0];
    playTrack(t, list);
  };

  const prevTrack = () => {
    const list = musicState.queueTrackIds.length > 0 ? musicState.queueTrackIds : MUSIC_TRACKS.map((t) => t.id);
    const idx = list.indexOf(musicState.currentTrackId ?? '');
    const prevIdx = (idx - 1 + list.length) % list.length;
    const t = MUSIC_TRACKS.find((x) => x.id === list[prevIdx]) ?? MUSIC_TRACKS[0];
    playTrack(t, list);
  };

  const toggleShuffle = () => setMusicState((p) => ({ ...p, shuffle: !p.shuffle }));
  const cycleRepeat = () =>
    setMusicState((p) => ({
      ...p,
      repeat: p.repeat === 'all' ? 'one' : p.repeat === 'one' ? 'off' : 'all',
    }));
  const setMusicFullscreen = (open: boolean) => setMusicState((p) => ({ ...p, fullscreenOpen: open }));

  const createPlaylist = (name: string, description: string) => {
    const pl: PlaylistItem = {
      id: `pl-${Date.now()}`,
      name: name.trim() || 'Untitled Playlist',
      description: description.trim(),
      trackIds: [],
      createdAt: new Date().toISOString(),
    };
    mutateWorkspace((ws) => ({ ...ws, playlists: [pl, ...ws.playlists] }));
  };

  const renamePlaylist = (id: string, name: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      playlists: ws.playlists.map((p) => (p.id === id ? { ...p, name } : p)),
    }));
  };

  const deletePlaylist = (id: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      playlists: ws.playlists.filter((p) => p.id !== id),
    }));
  };

  const addTrackToPlaylist = (playlistId: string, trackId: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      playlists: ws.playlists.map((p) =>
        p.id === playlistId && !p.trackIds.includes(trackId)
          ? { ...p, trackIds: [...p.trackIds, trackId] }
          : p
      ),
    }));
  };

  const removeTrackFromPlaylist = (playlistId: string, trackId: string) => {
    mutateWorkspace((ws) => ({
      ...ws,
      playlists: ws.playlists.map((p) =>
        p.id === playlistId ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) } : p
      ),
    }));
  };

  const toggleFavoriteTrack = (trackId: string) => {
    mutateWorkspace((ws) => {
      const has = ws.favoriteTracks.includes(trackId);
      return {
        ...ws,
        favoriteTracks: has
          ? ws.favoriteTracks.filter((id) => id !== trackId)
          : [...ws.favoriteTracks, trackId],
      };
    });
  };

  const toggleFavoriteSound = (soundId: string) => {
    mutateWorkspace((ws) => {
      const has = ws.favoriteSounds.includes(soundId);
      return {
        ...ws,
        favoriteSounds: has
          ? ws.favoriteSounds.filter((id) => id !== soundId)
          : [...ws.favoriteSounds, soundId],
      };
    });
  };

  const toggleBookmarkArticle = (id: string) => {
    mutateWorkspace((ws) => {
      const has = ws.bookmarkedArticles.includes(id);
      return {
        ...ws,
        bookmarkedArticles: has
          ? ws.bookmarkedArticles.filter((a) => a !== id)
          : [...ws.bookmarkedArticles, id],
      };
    });
  };

  const markArticleProgress = (id: string, progress: number) => {
    mutateWorkspace((ws) => ({
      ...ws,
      readArticles: { ...ws.readArticles, [id]: Math.max(ws.readArticles[id] ?? 0, progress) },
    }));
  };

  const addPersonalArticle = (article: BlogArticle) => {
    mutateWorkspace((ws) => ({
      ...ws,
      personalArticles: [article, ...ws.personalArticles],
    }));
  };

  const exportAllDataJSON = () => {
    return JSON.stringify({ settings, workspaces, activeWorkspaceId }, null, 2);
  };

  const importAllDataJSON = (json: string): boolean => {
    try {
      const parsed = JSON.parse(json) as StoredAppState;
      if (!parsed || !Array.isArray(parsed.workspaces) || parsed.workspaces.length === 0) {
        return false;
      }
      setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
      setWorkspaces(parsed.workspaces);
      setActiveWorkspaceId(parsed.activeWorkspaceId || parsed.workspaces[0].id);
      return true;
    } catch {
      return false;
    }
  };

  const resetWorkspaceData = () => {
    const fresh = createSeedWorkspace('ws-academic', 'Academic Workspace');
    setWorkspaces([fresh]);
    setActiveWorkspaceId(fresh.id);
    setSettings(DEFAULT_SETTINGS);
  };

  return (
    <AppContext.Provider
      value={{
        activeNav,
        setActiveNav,
        calendarMode,
        setCalendarMode,
        selectedDate,
        setSelectedDate,
        commandOpen,
        setCommandOpen,
        eventModalOpen,
        editingEvent,
        openNewEventModal,
        openEditEventModal,
        closeEventModal,
        settings,
        updateSettings,
        workspaces,
        activeWorkspace,
        switchWorkspace,
        createWorkspace,
        mutateWorkspace,
        upsertEvent,
        deleteEvent,
        duplicateEvent,
        upsertTask,
        deleteTask,
        upsertNote,
        deleteNote,
        upsertJournal,
        upsertExam,
        deleteExam,
        upsertGoal,
        deleteGoal,
        upsertHabit,
        deleteHabit,
        toggleHabitDate,
        upsertMistake,
        deleteMistake,
        addBlockedSite,
        toggleBlockedSite,
        deleteBlockedSite,
        addBlockedApp,
        toggleBlockedApp,
        deleteBlockedApp,
        updateBlockerSettings,
        updateSubjectPlans,
        reorderWidgets,
        pomodoro,
        setPomodoroConfig,
        startPomodoro,
        pausePomodoro,
        resetPomodoro,
        skipPomodoro,
        stopAndLogPomodoro,
        stopwatch,
        stopwatchElapsedMs,
        startStopwatch,
        pauseStopwatch,
        resetStopwatch,
        lapStopwatch,
        addCountdown,
        toggleCountdown,
        resetCountdown,
        deleteCountdown,
        upsertAlarm,
        deleteAlarm,
        firingAlarm,
        dismissAlarm,
        snoozeAlarm,
        ambientLevels,
        ambientVolume,
        setAmbientVolume,
        setSoundLevel,
        applySoundProfile,
        saveCustomSoundProfile,
        stopAllAmbientSounds,
        ambientSleepMinutes,
        setAmbientSleepTimer,
        musicState,
        musicVolume,
        setMusicVolume,
        playTrack,
        toggleMusicPlayPause,
        nextTrack,
        prevTrack,
        toggleShuffle,
        cycleRepeat,
        setMusicFullscreen,
        createPlaylist,
        renamePlaylist,
        deletePlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
        toggleFavoriteTrack,
        toggleFavoriteSound,
        toggleBookmarkArticle,
        markArticleProgress,
        addPersonalArticle,
        exportAllDataJSON,
        importAllDataJSON,
        resetWorkspaceData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
