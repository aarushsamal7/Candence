import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CalendarPlus,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AnimatedCounter,
  InteractiveGlassCard,
  KineticText,
  MagneticButton,
  ScrollReveal,
} from './MotionPrimitives';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { DAILY_QUOTES, MUSIC_TRACKS, SOUND_PRESETS } from '../data/seedData';
import {
  addDays,
  expandRecurringEvents,
  formatTimeDisplay,
  getWeekDates,
  parseDateKey,
  toDateKey,
} from '../utils/calendarMath';
import { calculateDailyStats, calculateRangeActivity } from '../utils/analyticsMath';

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HomeDashboard: React.FC = () => {
  const {
    activeWorkspace,
    settings,
    updateSettings,
    setActiveNav,
    openNewEventModal,
    openEditEventModal,
    upsertEvent,
    upsertTask,
    reorderWidgets,
    pomodoro,
    startPomodoro,
    pausePomodoro,
    resetPomodoro,
    stopwatch,
    stopwatchElapsedMs,
    startStopwatch,
    pauseStopwatch,
    resetStopwatch,
    ambientLevels,
    applySoundProfile,
    stopAllAmbientSounds,
    musicState,
    toggleMusicPlayPause,
  } = useApp();
  const { user } = useAuth();

  const [now, setNow] = useState(() => new Date());
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [dragWidgetId, setDragWidgetId] = useState<string | null>(null);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [quickEventTitle, setQuickEventTitle] = useState('');
  const [quickEventTime, setQuickEventTime] = useState('16:00');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = toDateKey(now);
  const weekDates = useMemo(
    () => getWeekDates(todayKey, settings.firstDayOfWeek),
    [todayKey, settings.firstDayOfWeek]
  );

  const todayEvents = useMemo(
    () => expandRecurringEvents(activeWorkspace.events, todayKey, todayKey),
    [activeWorkspace.events, todayKey]
  );

  const upcomingClasses = useMemo(() => {
    const next7 = addDays(todayKey, 7);
    return expandRecurringEvents(activeWorkspace.events, todayKey, next7)
      .filter((e) => e.category === 'school-classes' || e.category === 'coaching-classes' || !e.completed)
      .slice(0, 5);
  }, [activeWorkspace.events, todayKey]);

  const upcomingExams = useMemo(
    () =>
      [...activeWorkspace.exams]
        .filter((e) => e.date >= todayKey)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4),
    [activeWorkspace.exams, todayKey]
  );

  const dailyStats = useMemo(
    () =>
      calculateDailyStats(
        todayKey,
        activeWorkspace.events,
        activeWorkspace.tasks,
        activeWorkspace.focusSessions
      ),
    [todayKey, activeWorkspace.events, activeWorkspace.tasks, activeWorkspace.focusSessions]
  );

  const weeklyActivity = useMemo(
    () =>
      calculateRangeActivity(
        weekDates[0],
        7,
        activeWorkspace.events,
        activeWorkspace.tasks,
        activeWorkspace.focusSessions
      ),
    [weekDates, activeWorkspace.events, activeWorkspace.tasks, activeWorkspace.focusSessions]
  );

  const totalWeeklyStudyMinutes = weeklyActivity.reduce((s, d) => s + d.focusMinutes, 0);
  const quote = DAILY_QUOTES[now.getDate() % DAILY_QUOTES.length];
  const currentTrack =
    MUSIC_TRACKS.find((t) => t.id === musicState.currentTrackId) ?? MUSIC_TRACKS[0];

  const handleQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;
    upsertTask({
      id: `tsk-${Date.now()}`,
      title: quickTaskTitle.trim(),
      description: '',
      subject: 'mathematics',
      chapter: '',
      category: 'Homework',
      priority: 'medium',
      dueDate: todayKey,
      dueTime: '20:00',
      estimatedMinutes: 30,
      actualMinutes: 0,
      checklist: [],
      attachments: [],
      notes: '',
      tags: [],
      reminderMinutes: 15,
      recurrence: 'none',
      completed: false,
      createdAt: new Date().toISOString(),
    });
    setQuickTaskTitle('');
  };

  const handleQuickEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickEventTitle.trim()) return;
    const [h, m] = quickEventTime.split(':').map(Number);
    const endMins = Math.min(23 * 60 + 59, (h || 16) * 60 + (m || 0) + 60);
    const endTime = `${String(Math.floor(endMins / 60)).padStart(2, '0')}:${String(endMins % 60).padStart(2, '0')}`;
    upsertEvent({
      id: `ev-${Date.now()}`,
      title: quickEventTitle.trim(),
      description: '',
      category: 'revision',
      calendarScope: 'academic',
      date: todayKey,
      startTime: quickEventTime,
      endTime,
      priority: 'medium',
      recurrence: 'none',
      reminderMinutes: settings.defaultReminderMinutes,
      completed: false,
      location: 'Study Desk',
      link: '',
      notes: '',
      subtasks: [],
      attachments: [],
      createdAt: new Date().toISOString(),
    });
    setQuickEventTitle('');
  };

  const handleDropWidget = (targetId: string) => {
    if (!dragWidgetId || dragWidgetId === targetId) return;
    const list = [...activeWorkspace.widgets];
    const fromIdx = list.findIndex((w) => w.id === dragWidgetId);
    const toIdx = list.findIndex((w) => w.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    reorderWidgets(list);
    setDragWidgetId(null);
  };

  const toggleWidgetVisibility = (id: string) => {
    reorderWidgets(
      activeWorkspace.widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w))
    );
  };

  const cycleWidgetSize = (id: string) => {
    reorderWidgets(
      activeWorkspace.widgets.map((w) =>
        w.id === id
          ? { ...w, size: w.size === 'sm' ? 'md' : w.size === 'md' ? 'lg' : 'sm' }
          : w
      )
    );
  };

  const greeting =
    now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';

  const gridColsClass =
    settings.dashboardLayout === 'focus'
      ? 'grid-cols-1 lg:grid-cols-2'
      : settings.dashboardLayout === 'planner'
        ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
        : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

  const getSpanClass = (size: 'sm' | 'md' | 'lg') => {
    if (size === 'lg') return 'md:col-span-2 xl:col-span-3';
    if (size === 'md') return 'col-span-1';
    return 'col-span-1';
  };

  const upcomingDeadlines = activeWorkspace.tasks
    .filter((t) => !t.completed)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);

  const recentlyCompleted = activeWorkspace.tasks
    .filter((t) => t.completed)
    .slice(0, 4);

  const renderWidget = (id: string) => {
    switch (id) {
      case 'w-hero': {
        const plannedHours = Math.max(
          1,
          Math.round((dailyStats.plannedStudyMinutes / 60) * 10) / 10
        );
        const completedHours =
          Math.round(((dailyStats.totalFocusMinutes + dailyStats.actualEventMinutes) / 60) * 10) /
          10;
        const heroPct = Math.min(100, Math.round((completedHours / plannedHours) * 100));
        return (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--cadence-text-muted)] flex flex-wrap items-center gap-1.5">
                <span>
                  {now.toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                {settings.showWeatherWidget && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{settings.weatherCity}</span>
                    <span aria-hidden="true">·</span>
                    <span>Clear 16°C</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight">
                <KineticText
                  text={`${greeting}, ${settings.userName === 'Student' && user?.displayName ? user.displayName : settings.userName}`}
                  mode="words"
                />
              </h2>
              <p className="text-sm text-[var(--cadence-text-muted)] max-w-2xl">
                {todayEvents.length} scheduled {todayEvents.length === 1 ? 'block' : 'blocks'} today ·{' '}
                {dailyStats.remainingTasks} {dailyStats.remainingTasks === 1 ? 'task' : 'tasks'} remaining ·{' '}
                <strong className="font-bold text-[var(--cadence-text)]">{completedHours}h</strong> completed today.
              </p>
            </div>
            <div className="flex items-center gap-5 shrink-0">
              {/* Modern Semi-Circular Arc Gauge inspired by attached reference */}
              <svg viewBox="0 0 110 64" className="w-28 h-16 hidden sm:block" aria-hidden="true">
                <path
                  d="M 12 54 A 43 43 0 0 1 98 54"
                  fill="none"
                  stroke="var(--cadence-border)"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d="M 12 54 A 43 43 0 0 1 98 54"
                  fill="none"
                  stroke="var(--cadence-accent)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray="135"
                  strokeDashoffset={135 - (135 * Math.max(8, heroPct)) / 100}
                  style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
                <text
                  x="55"
                  y="48"
                  textAnchor="middle"
                  className="fill-[var(--cadence-text)] text-[11px] font-bold font-mono-tabular"
                >
                  {heroPct}%
                </text>
              </svg>
              <div className="text-right">
                <div className="font-mono-tabular text-3xl font-bold tracking-tight">
                  {now.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: settings.timeFormat === '12h',
                  })}
                </div>
                <div className="text-xs text-[var(--cadence-text-muted)]">
                  {pomodoro.running
                    ? `Active Focus: ${pomodoro.taskTitle} (${formatTimer(pomodoro.remainingSeconds)})`
                    : 'Ready for deep focus'}
                </div>
              </div>
              <MagneticButton
                type="button"
                onClick={() => setActiveNav('calendar')}
                className="px-4 py-2.5 rounded-full bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-bold whitespace-nowrap shrink-0 hover:opacity-90 inline-flex items-center gap-1.5"
              >
                Open Calendar <ArrowUpRight className="w-3.5 h-3.5" />
              </MagneticButton>
            </div>
          </div>
        );
      }

      case 'w-schedule':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">Today&apos;s Study Schedule</h3>
              <button
                type="button"
                onClick={() => setActiveNav('calendar')}
                aria-label="Open full calendar grid"
                className="w-7 h-7 rounded-full bg-[var(--cadence-text)] text-[var(--cadence-surface-solid)] flex items-center justify-center hover:opacity-85 transition-opacity"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {todayEvents.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--cadence-text-muted)]">
                No study blocks scheduled for today.
              </div>
            ) : (
              <ul className="divide-y divide-[var(--cadence-border)]">
                {todayEvents.map((ev) => {
                  const cat = activeWorkspace.categories.find((c) => c.id === ev.category);
                  return (
                    <li key={ev.instanceId} className="py-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          aria-label={`Mark ${ev.title} complete`}
                          checked={ev.completed}
                          onChange={() => {
                            const orig = activeWorkspace.events.find((e) => e.id === ev.sourceEventId);
                            if (orig) upsertEvent({ ...orig, completed: !orig.completed });
                          }}
                        />
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: ev.color || cat?.color || '#2563eb' }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const orig = activeWorkspace.events.find((e) => e.id === ev.sourceEventId);
                            if (orig) openEditEventModal(orig);
                          }}
                          className={`text-left text-xs font-medium truncate hover:underline ${
                            ev.completed ? 'line-through opacity-60' : ''
                          }`}
                        >
                          {ev.title}
                        </button>
                      </div>
                      <span className="font-mono-tabular text-[11px] text-[var(--cadence-text-muted)] shrink-0">
                        {formatTimeDisplay(ev.startTime, settings.timeFormat)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="pt-1 text-[11px] text-[var(--cadence-text-muted)]">
              Next up: {upcomingClasses[0]?.title ?? 'No upcoming classes or study blocks'}
            </div>
          </div>
        );

      case 'w-pomodoro': {
        const totalSec = Math.max(1, pomodoro.plannedMinutes * 60);
        const pct = Math.round(((totalSec - pomodoro.remainingSeconds) / totalSec) * 100);
        const ringR = 26;
        const ringC = 2 * Math.PI * ringR;
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">Pomodoro Focus</h3>
              <button
                type="button"
                onClick={() => setActiveNav('focus-timer')}
                aria-label="Open full focus timer"
                className="w-7 h-7 rounded-full bg-[var(--cadence-text)] text-[var(--cadence-surface-solid)] flex items-center justify-center hover:opacity-85 transition-opacity"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center justify-between gap-4 py-1">
              <div className="flex items-center gap-3.5">
                <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                    <circle
                      cx="32"
                      cy="32"
                      r={ringR}
                      fill="none"
                      stroke="var(--cadence-border)"
                      strokeWidth="5"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r={ringR}
                      fill="none"
                      stroke="var(--cadence-accent)"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={ringC}
                      strokeDashoffset={ringC - (ringC * pct) / 100}
                      style={{ transition: 'stroke-dashoffset 350ms ease' }}
                    />
                  </svg>
                  <span className="absolute font-mono-tabular text-[11px] font-bold">
                    <AnimatedCounter value={pct} suffix="%" />
                  </span>
                </div>
                <div>
                  <div className="font-mono-tabular text-3xl font-bold tracking-tight">
                    {formatTimer(pomodoro.remainingSeconds)}
                  </div>
                  <div className="text-xs text-[var(--cadence-text-muted)] capitalize mt-0.5">
                    {pomodoro.mode.replace('-', ' ')} · {pomodoro.taskTitle}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={pomodoro.running ? pausePomodoro : startPomodoro}
                  aria-label={pomodoro.running ? 'Pause Pomodoro' : 'Start Pomodoro'}
                  className="px-3.5 py-2 rounded-full bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-bold flex items-center gap-1"
                >
                  {pomodoro.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {pomodoro.running ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={resetPomodoro}
                  aria-label="Reset Pomodoro"
                  className="p-2 rounded-full border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      }

      case 'w-exams':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">Upcoming Examinations</h3>
              <button
                type="button"
                onClick={() => setActiveNav('examinations')}
                aria-label="Open examination centre"
                className="w-7 h-7 rounded-full bg-[var(--cadence-text)] text-[var(--cadence-surface-solid)] flex items-center justify-center hover:opacity-85 transition-opacity"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {upcomingExams.length === 0 ? (
              <p className="text-xs text-[var(--cadence-text-muted)] py-4">No upcoming exams.</p>
            ) : (
              <ul className="space-y-2">
                {upcomingExams.map((ex) => {
                  const daysLeft = Math.max(
                    0,
                    Math.ceil((parseDateKey(ex.date).getTime() - parseDateKey(todayKey).getTime()) / 86400000)
                  );
                  return (
                    <li
                      key={ex.id}
                      className="flex items-center justify-between gap-2 py-1.5 border-b border-[var(--cadence-border)] last:border-b-0 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{ex.title}</div>
                        <div className="text-[11px] text-[var(--cadence-text-muted)]">
                          {ex.date} · {ex.location}
                        </div>
                      </div>
                      <span className="font-mono-tabular text-xs font-bold text-[var(--cadence-accent)] shrink-0">
                        {daysLeft}d left
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );

      case 'w-goals': {
        const maxDayMins = Math.max(30, ...weeklyActivity.map((d) => d.focusMinutes));
        const sparkPoints = weeklyActivity
          .map((d, i) => {
            const x = (i / Math.max(1, weeklyActivity.length - 1)) * 120;
            const y = 30 - (d.focusMinutes / maxDayMins) * 24;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">Daily Goals &amp; Weekly Progress</h3>
              <button
                type="button"
                onClick={() => setActiveNav('analytics')}
                aria-label="Open analytics view"
                className="w-7 h-7 rounded-full bg-[var(--cadence-text)] text-[var(--cadence-surface-solid)] flex items-center justify-center hover:opacity-85 transition-opacity"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 glass-panel-muted flex items-end justify-between gap-2">
                <div>
                  <div className="text-[var(--cadence-text-muted)]">Weekly Study</div>
                  <div className="font-mono-tabular text-xl font-bold mt-0.5">
                    {(totalWeeklyStudyMinutes / 60).toFixed(1)}h
                  </div>
                </div>
                <svg viewBox="0 0 120 34" className="w-16 h-8 shrink-0" aria-hidden="true">
                  <polyline
                    fill="none"
                    stroke="var(--cadence-accent)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={sparkPoints}
                  />
                </svg>
              </div>
              <div className="p-3 glass-panel-muted">
                <div className="text-[var(--cadence-text-muted)]">Today Planned</div>
                <div className="font-mono-tabular text-xl font-bold mt-0.5">
                  {dailyStats.plannedStudyMinutes}m
                </div>
              </div>
            </div>
            {activeWorkspace.goals.length === 0 ? (
              <div className="py-2 text-xs text-[var(--cadence-text-muted)] flex items-center justify-between">
                <span>No goals set yet.</span>
                <button
                  type="button"
                  onClick={() => setActiveNav('goals')}
                  className="text-[var(--cadence-accent)] hover:underline"
                >
                  Create a goal →
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {activeWorkspace.goals.slice(0, 3).map((g) => {
                  const pct = Math.min(100, Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100));
                  return (
                    <div key={g.id} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="truncate">{g.title}</span>
                        <span className="font-mono-tabular text-[var(--cadence-text-muted)]">
                          {g.currentValue}/{g.targetValue} {g.unit}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--cadence-surface-muted)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--cadence-accent)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      }

      case 'w-quick':
        return (
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold">Quick Capture</h3>
            <form onSubmit={handleQuickEvent} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={quickEventTitle}
                  onChange={(e) => setQuickEventTitle(e.target.value)}
                  placeholder="Quick calendar event..."
                  aria-label="Quick calendar event title"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
                />
                <input
                  type="time"
                  value={quickEventTime}
                  onChange={(e) => setQuickEventTime(e.target.value)}
                  aria-label="Quick event start time"
                  className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular"
                />
                <button
                  type="submit"
                  aria-label="Add quick event"
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
            <form onSubmit={handleQuickTask} className="flex gap-2">
              <input
                type="text"
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                placeholder="Quick assignment or task..."
                aria-label="Quick task title"
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
              />
              <button
                type="submit"
                aria-label="Add quick task"
                className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] text-xs font-medium flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Task
              </button>
            </form>
            <button
              type="button"
              onClick={() => openNewEventModal()}
              className="text-xs text-[var(--cadence-accent)] hover:underline"
            >
              Open full event editor →
            </button>
          </div>
        );

      case 'w-audio':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold">Ambient Soundscapes &amp; Music</h3>
              <button
                type="button"
                onClick={() => setActiveNav('sounds')}
                className="text-xs text-[var(--cadence-accent)] hover:underline"
              >
                Mixer
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SOUND_PRESETS.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applySoundProfile(p)}
                  className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
                >
                  {p.name}
                </button>
              ))}
              {Object.keys(ambientLevels).length > 0 && (
                <button
                  type="button"
                  onClick={stopAllAmbientSounds}
                  className="px-2.5 py-1 rounded-lg text-xs text-red-500 border border-red-500/30"
                >
                  Mute Ambient
                </button>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--cadence-border)]">
              <div className="min-w-0">
                <div className="text-xs font-medium truncate">{currentTrack.title}</div>
                <div className="text-[11px] text-[var(--cadence-text-muted)] truncate">
                  {currentTrack.artist}
                </div>
              </div>
              <button
                type="button"
                onClick={toggleMusicPlayPause}
                className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs font-medium hover:bg-[var(--cadence-surface-muted)]"
              >
                {musicState.playing ? 'Pause Music' : 'Play Music'}
              </button>
            </div>
          </div>
        );

      case 'w-deadlines':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold">Deadlines &amp; Completed</h3>
              <button
                type="button"
                onClick={() => setActiveNav('tasks')}
                className="text-xs text-[var(--cadence-accent)] hover:underline"
              >
                All tasks
              </button>
            </div>
            {upcomingDeadlines.length === 0 && recentlyCompleted.length === 0 ? (
              <p className="text-xs text-[var(--cadence-text-muted)] py-4">
                No pending tasks or deadlines.
              </p>
            ) : (
              <>
                <ul className="space-y-1.5 text-xs">
                  {upcomingDeadlines.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={t.completed}
                          onChange={() =>
                            upsertTask({
                              ...t,
                              completed: true,
                              completedAt: new Date().toISOString(),
                            })
                          }
                        />
                        <span className="truncate">{t.title}</span>
                      </label>
                      <span className="font-mono-tabular text-[11px] text-[var(--cadence-text-muted)] shrink-0">
                        {t.dueDate}
                      </span>
                    </li>
                  ))}
                </ul>
                {recentlyCompleted.length > 0 && (
                  <div className="pt-2 border-t border-[var(--cadence-border)] text-[11px] text-[var(--cadence-text-muted)]">
                    <Check className="w-3 h-3 inline mr-1" />
                    Recently finished: {recentlyCompleted[0].title}
                  </div>
                )}
              </>
            )}
          </div>
        );

      case 'w-stopwatch':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold">Stopwatch &amp; Reminders</h3>
              <button
                type="button"
                onClick={() => setActiveNav('stopwatch')}
                className="text-xs text-[var(--cadence-accent)] hover:underline"
              >
                Laps
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-2xl font-semibold">
                {new Date(stopwatchElapsedMs).toISOString().slice(11, 21)}
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={stopwatch.running ? pauseStopwatch : startStopwatch}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
                >
                  {stopwatch.running ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={resetStopwatch}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
                >
                  Reset
                </button>
              </div>
            </div>
            <div className="text-[11px] text-[var(--cadence-text-muted)]">
              {activeWorkspace.notifications.filter((n) => !n.read)[0]?.title ??
                'All reminders acknowledged.'}
            </div>
          </div>
        );

      case 'w-quote':
      default:
        return (
          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold">Daily Academic Reflection</h3>
            <blockquote className="font-serif-editorial italic text-sm leading-relaxed">
              &ldquo;{quote.text}&rdquo;
            </blockquote>
            <div className="text-xs text-[var(--cadence-text-muted)]">
              — {quote.author} · {activeWorkspace.exams.length} active exams tracked ·{' '}
              {activeWorkspace.notes.length} study notes
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar for Dashboard Layouts & Widget Customization */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]">
          {(['balanced', 'focus', 'planner'] as const).map((layout) => (
            <button
              key={layout}
              type="button"
              onClick={() => updateSettings({ dashboardLayout: layout })}
              className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                settings.dashboardLayout === layout
                  ? 'bg-[var(--cadence-surface-solid)] shadow-xs'
                  : 'text-[var(--cadence-text-muted)] hover:text-[var(--cadence-text)]'
              }`}
            >
              {layout}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setCustomizeOpen((v) => !v)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs font-medium hover:bg-[var(--cadence-surface-muted)]"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Customize Widgets</span>
        </button>
      </div>

      {customizeOpen && (
        <div className="glass-panel p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">
              Drag cards below or toggle visibility &amp; size
            </span>
            <span className="text-[11px] text-[var(--cadence-text-muted)]">
              Changes save automatically
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {activeWorkspace.widgets.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)] text-xs"
              >
                <span className="truncate font-medium">{w.title}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => cycleWidgetSize(w.id)}
                    title="Resize widget"
                    className="px-1.5 py-0.5 rounded border border-[var(--cadence-border)] text-[10px] uppercase font-mono-tabular"
                  >
                    {w.size}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWidgetVisibility(w.id)}
                    aria-label={w.visible ? `Hide ${w.title}` : `Show ${w.title}`}
                    className="p-1 rounded hover:bg-[var(--cadence-surface-solid)]"
                  >
                    {w.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 opacity-50" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Drag-and-drop Widget Grid */}
      <div className={`grid ${gridColsClass} gap-4`}>
        {activeWorkspace.widgets
          .filter((w) => w.visible)
          .map((w, idx) => (
            <ScrollReveal
              key={w.id}
              delay={idx * 0.04}
              variant={idx === 0 ? 'blur-focus' : idx % 3 === 0 ? 'scale-in' : 'fade-up'}
              className={getSpanClass(w.size)}
            >
              <InteractiveGlassCard
                draggable
                featured={w.id === 'w-hero'}
                onDragStart={() => setDragWidgetId(w.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropWidget(w.id)}
                className="h-full p-5 group"
              >
                <div
                  className="absolute top-3 left-3 opacity-0 group-hover:opacity-60 transition-opacity cursor-grab z-10"
                  title="Drag to reorder widget"
                  aria-hidden="true"
                >
                  <GripVertical className="w-3.5 h-3.5" />
                </div>
                {renderWidget(w.id)}
              </InteractiveGlassCard>
            </ScrollReveal>
          ))}
      </div>
    </div>
  );
};
