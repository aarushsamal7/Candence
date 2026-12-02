import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Flag, Pause, Play, Plus, RotateCcw, SkipForward, Square, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryId } from '../types';
import { calculatePomodoroSummary } from '../utils/analyticsMath';
import { parseDateKey, toDateKey } from '../utils/calendarMath';

const POMODORO_PRESETS = [15, 20, 25, 30, 45, 50, 60, 90];

export const FocusTimerView: React.FC = () => {
  const {
    activeWorkspace,
    settings,
    updateSettings,
    pomodoro,
    setPomodoroConfig,
    startPomodoro,
    pausePomodoro,
    resetPomodoro,
    skipPomodoro,
    stopAndLogPomodoro,
  } = useApp();

  const summary = useMemo(
    () => calculatePomodoroSummary(activeWorkspace.focusSessions),
    [activeWorkspace.focusSessions]
  );

  const totalSecs = Math.max(1, pomodoro.plannedMinutes * 60);
  const pct = Math.max(0, Math.min(100, ((totalSecs - pomodoro.remainingSeconds) / totalSecs) * 100));
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const mins = Math.floor(pomodoro.remainingSeconds / 60);
  const secs = pomodoro.remainingSeconds % 60;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 glass-panel p-6 flex flex-col items-center justify-center space-y-6">
        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]">
          {(
            [
              { id: 'focus', label: 'Focus', mins: settings.pomodoroFocusMinutes },
              { id: 'short-break', label: 'Short Break', mins: settings.pomodoroShortBreakMinutes },
              { id: 'long-break', label: 'Long Break', mins: settings.pomodoroLongBreakMinutes },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() =>
                setPomodoroConfig({
                  mode: m.id,
                  running: false,
                  endTimestamp: null,
                  plannedMinutes: m.mins,
                  remainingSeconds: m.mins * 60,
                })
              }
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                pomodoro.mode === m.id
                  ? 'bg-[var(--cadence-surface-solid)] shadow-xs'
                  : 'text-[var(--cadence-text-muted)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Circular SVG Ring */}
        <div className="relative w-60 h-60 flex items-center justify-center">
          <svg className="w-60 h-60 -rotate-90" viewBox="0 0 240 240">
            <circle
              cx="120"
              cy="120"
              r={radius}
              stroke="var(--cadence-border)"
              strokeWidth="10"
              fill="none"
            />
            <circle
              cx="120"
              cy="120"
              r={radius}
              stroke="var(--cadence-accent)"
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <div className="font-mono-tabular text-5xl font-bold tracking-tight">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
            <div className="text-xs text-[var(--cadence-text-muted)] mt-1">
              Session #{pomodoro.completedInCycle + 1} · {pomodoro.mode.replace('-', ' ')}
            </div>
          </div>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap justify-center gap-1.5">
          {POMODORO_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() =>
                setPomodoroConfig({
                  mode: 'focus',
                  running: false,
                  endTimestamp: null,
                  plannedMinutes: p,
                  remainingSeconds: p * 60,
                })
              }
              className={`px-2.5 py-1 rounded-lg border text-xs font-mono-tabular ${
                pomodoro.plannedMinutes === p
                  ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)] font-semibold'
                  : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
              }`}
            >
              {p}m
            </button>
          ))}
        </div>

        {/* Subject & Task Binding */}
        <div className="w-full max-w-md grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <select
            aria-label="Focus subject"
            value={pomodoro.subject}
            onChange={(e) => setPomodoroConfig({ subject: e.target.value as CategoryId })}
            className="px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          >
            {activeWorkspace.categories
              .filter((c) => c.isAcademic)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
          </select>
          <input
            type="text"
            value={pomodoro.taskTitle}
            onChange={(e) => setPomodoroConfig({ taskTitle: e.target.value })}
            placeholder="Current study task..."
            aria-label="Focus task label"
            className="px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
        </div>

        {/* Transport Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={pomodoro.running ? pausePomodoro : startPomodoro}
            className="px-6 py-2.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-sm font-medium flex items-center gap-2"
          >
            {pomodoro.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {pomodoro.running ? 'Pause' : 'Start Focus'}
          </button>
          <button
            type="button"
            onClick={resetPomodoro}
            className="px-3.5 py-2.5 rounded-lg border border-[var(--cadence-border)] text-xs font-medium flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restart
          </button>
          <button
            type="button"
            onClick={skipPomodoro}
            className="px-3.5 py-2.5 rounded-lg border border-[var(--cadence-border)] text-xs font-medium flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
          >
            <SkipForward className="w-3.5 h-3.5" /> Skip
          </button>
          <button
            type="button"
            onClick={stopAndLogPomodoro}
            className="px-3.5 py-2.5 rounded-lg border border-[var(--cadence-border)] text-xs font-medium flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
          >
            <Square className="w-3.5 h-3.5" /> Stop &amp; Log
          </button>
        </div>
      </div>

      {/* Right: Custom Durations & Real Focus Stats */}
      <div className="lg:col-span-5 space-y-4">
        <div className="glass-panel p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold">Real Focus Statistics</h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 glass-panel-muted">
              <div className="text-[var(--cadence-text-muted)]">Total Focus Time</div>
              <div className="font-mono-tabular text-xl font-semibold mt-0.5">
                {summary.totalMinutes}m
              </div>
            </div>
            <div className="p-3 glass-panel-muted">
              <div className="text-[var(--cadence-text-muted)]">Completed Sessions</div>
              <div className="font-mono-tabular text-xl font-semibold mt-0.5">
                {summary.completedSessions}
              </div>
            </div>
            <div className="p-3 glass-panel-muted">
              <div className="text-[var(--cadence-text-muted)]">Average Length</div>
              <div className="font-mono-tabular text-xl font-semibold mt-0.5">
                {summary.averageSessionMinutes}m
              </div>
            </div>
            <div className="p-3 glass-panel-muted">
              <div className="text-[var(--cadence-text-muted)]">Interrupted</div>
              <div className="font-mono-tabular text-xl font-semibold mt-0.5">
                {summary.interruptedSessions}
              </div>
            </div>
          </div>
        </div>

        <div className="glass-panel p-5 space-y-3 text-xs">
          <h3 className="font-display text-sm font-semibold">Custom Timer Intervals</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Focus (min)</label>
              <input
                type="number"
                min={5}
                max={180}
                value={settings.pomodoroFocusMinutes}
                onChange={(e) => {
                  const val = Math.max(5, Number(e.target.value));
                  updateSettings({ pomodoroFocusMinutes: val });
                  if (pomodoro.mode === 'focus' && !pomodoro.running) {
                    setPomodoroConfig({ plannedMinutes: val, remainingSeconds: val * 60 });
                  }
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Short Break (min)</label>
              <input
                type="number"
                min={1}
                max={30}
                value={settings.pomodoroShortBreakMinutes}
                onChange={(e) => updateSettings({ pomodoroShortBreakMinutes: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Long Break (min)</label>
              <input
                type="number"
                min={5}
                max={60}
                value={settings.pomodoroLongBreakMinutes}
                onChange={(e) => updateSettings({ pomodoroLongBreakMinutes: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Long Break Interval</label>
              <input
                type="number"
                min={2}
                max={8}
                value={settings.pomodoroSessionsBeforeLongBreak}
                onChange={(e) =>
                  updateSettings({ pomodoroSessionsBeforeLongBreak: Number(e.target.value) })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={settings.pomodoroAutoTransition}
              onChange={(e) => updateSettings({ pomodoroAutoTransition: e.target.checked })}
            />
            Automatically start next session
          </label>
        </div>
      </div>
    </div>
  );
};

export const StopwatchView: React.FC = () => {
  const { stopwatch, stopwatchElapsedMs, startStopwatch, pauseStopwatch, resetStopwatch, lapStopwatch } =
    useApp();

  const fmt = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const cs = Math.floor((ms % 1000) / 10);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };

  const bestLapMs =
    stopwatch.laps.length > 0 ? Math.min(...stopwatch.laps.map((l) => l.splitMs)) : null;
  const avgLapMs =
    stopwatch.laps.length > 0
      ? Math.round(stopwatch.laps.reduce((s, l) => s + l.splitMs, 0) / stopwatch.laps.length)
      : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-6 glass-panel p-8 flex flex-col items-center justify-center space-y-6">
        <div className="font-mono-tabular text-4xl sm:text-5xl font-bold tracking-tight">
          {fmt(stopwatchElapsedMs)}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={stopwatch.running ? pauseStopwatch : startStopwatch}
            className="px-5 py-2.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-sm font-medium"
          >
            {stopwatch.running ? 'Pause' : stopwatchElapsedMs > 0 ? 'Resume' : 'Start'}
          </button>
          <button
            type="button"
            onClick={lapStopwatch}
            disabled={!stopwatch.running && stopwatchElapsedMs === 0}
            className="px-4 py-2.5 rounded-lg border border-[var(--cadence-border)] text-xs font-medium disabled:opacity-40 hover:bg-[var(--cadence-surface-muted)]"
          >
            <Flag className="w-3.5 h-3.5 inline mr-1" /> Lap
          </button>
          <button
            type="button"
            onClick={resetStopwatch}
            className="px-4 py-2.5 rounded-lg border border-[var(--cadence-border)] text-xs font-medium hover:bg-[var(--cadence-surface-muted)]"
          >
            Reset
          </button>
        </div>

        {stopwatch.laps.length > 0 && (
          <div className="flex gap-6 text-xs text-[var(--cadence-text-muted)] pt-2">
            <span>
              Best Lap: <strong className="font-mono-tabular">{fmt(bestLapMs ?? 0)}</strong>
            </span>
            <span>
              Average Lap: <strong className="font-mono-tabular">{fmt(avgLapMs ?? 0)}</strong>
            </span>
          </div>
        )}
      </div>

      <div className="lg:col-span-6 glass-panel p-5 space-y-3">
        <h3 className="font-display text-sm font-semibold">Recorded Laps ({stopwatch.laps.length})</h3>
        {stopwatch.laps.length === 0 ? (
          <p className="text-xs text-[var(--cadence-text-muted)] py-8 text-center">
            Start the stopwatch and press Lap to benchmark practice problem timings.
          </p>
        ) : (
          <table className="w-full text-xs font-mono-tabular">
            <thead>
              <tr className="border-b border-[var(--cadence-border)] text-left text-[var(--cadence-text-muted)]">
                <th className="py-2">Lap</th>
                <th className="py-2">Split</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cadence-border)]">
              {[...stopwatch.laps].reverse().map((l) => (
                <tr key={l.id}>
                  <td className="py-2">#{l.index}</td>
                  <td className="py-2">{fmt(l.splitMs)}</td>
                  <td className="py-2 text-right">{fmt(l.totalMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export const ClockView: React.FC = () => {
  const {
    settings,
    updateSettings,
    activeWorkspace,
    addCountdown,
    toggleCountdown,
    resetCountdown,
    deleteCountdown,
    upsertAlarm,
    deleteAlarm,
    firingAlarm,
    dismissAlarm,
    snoozeAlarm,
  } = useApp();

  const [now, setNow] = useState(() => new Date());
  const [cdLabel, setCdLabel] = useState('');
  const [cdMins, setCdMins] = useState(30);
  const [alarmTime, setAlarmTime] = useState('07:30');
  const [alarmLabel, setAlarmLabel] = useState('Morning Study Block');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const secDeg = now.getSeconds() * 6;
  const minDeg = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const hrDeg = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;

  const worldZones = [
    { label: 'Local', tz: settings.timezone },
    { label: 'London (UTC/BST)', tz: 'Europe/London' },
    { label: 'New York (ET)', tz: 'America/New_York' },
    { label: 'Tokyo (JST)', tz: 'Asia/Tokyo' },
  ];

  const todayKey = toDateKey(now);

  return (
    <div className="space-y-5">
      {firingAlarm && (
        <div className="glass-panel p-4 border-amber-500 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-amber-500" />
            <div>
              <div className="font-semibold text-sm">{firingAlarm.label}</div>
              <div className="text-xs text-[var(--cadence-text-muted)]">Alarm triggered ({firingAlarm.time})</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => snoozeAlarm(5)}
              className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs"
            >
              Snooze 5m
            </button>
            <button
              type="button"
              onClick={dismissAlarm}
              className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Digital + Analog + World Clocks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-panel p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ timeFormat: settings.timeFormat === '12h' ? '24h' : '12h' })}
                className="px-2.5 py-1 rounded border border-[var(--cadence-border)] text-xs"
              >
                {settings.timeFormat.toUpperCase()} Format
              </button>
            </div>
            <div className="font-mono-tabular text-4xl sm:text-5xl font-bold tracking-tight">
              {now.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: settings.timeFormat === '12h',
              })}
            </div>
            <div className="text-sm text-[var(--cadence-text-muted)]">
              {now.toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </div>
          </div>

          {/* Analog SVG Clock */}
          <svg viewBox="0 0 120 120" className="w-32 h-32 shrink-0" aria-label="Analog clock">
            <circle cx="60" cy="60" r="54" fill="none" stroke="var(--cadence-border)" strokeWidth="2" />
            <line
              x1="60"
              y1="60"
              x2="60"
              y2="30"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinecap="round"
              transform={`rotate(${hrDeg} 60 60)`}
            />
            <line
              x1="60"
              y1="60"
              x2="60"
              y2="18"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              transform={`rotate(${minDeg} 60 60)`}
            />
            <line
              x1="60"
              y1="66"
              x2="60"
              y2="14"
              stroke="var(--cadence-accent)"
              strokeWidth="1.5"
              strokeLinecap="round"
              transform={`rotate(${secDeg} 60 60)`}
            />
            <circle cx="60" cy="60" r="3" fill="var(--cadence-accent)" />
          </svg>
        </div>

        <div className="lg:col-span-5 glass-panel p-5 space-y-2.5">
          <h3 className="font-display text-sm font-semibold">World Time Zones</h3>
          <ul className="divide-y divide-[var(--cadence-border)] text-xs">
            {worldZones.map((z) => {
              let tStr = '';
              try {
                tStr = now.toLocaleTimeString([], {
                  timeZone: z.tz,
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: settings.timeFormat === '12h',
                });
              } catch {
                tStr = '--:--';
              }
              return (
                <li key={z.label} className="py-2 flex items-center justify-between">
                  <span>{z.label}</span>
                  <span className="font-mono-tabular font-semibold">{tStr}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Custom Countdowns & Alarms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel p-5 space-y-4">
          <h3 className="font-display text-sm font-semibold">Custom Countdown Timers</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={cdLabel}
              onChange={(e) => setCdLabel(e.target.value)}
              placeholder="Timer label (e.g., Practice Test)..."
              className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
            />
            <input
              type="number"
              min={1}
              max={300}
              value={cdMins}
              onChange={(e) => setCdMins(Number(e.target.value))}
              className="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular"
            />
            <button
              type="button"
              onClick={() => {
                addCountdown(cdLabel, cdMins);
                setCdLabel('');
              }}
              className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5 inline" /> Add
            </button>
          </div>
          {activeWorkspace.countdowns.length === 0 ? (
            <p className="text-xs text-[var(--cadence-text-muted)] py-4 text-center">
              No custom countdowns yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {activeWorkspace.countdowns.map((cd) => {
                const m = Math.floor(cd.remainingSeconds / 60);
                const s = cd.remainingSeconds % 60;
                return (
                  <li
                    key={cd.id}
                    className="p-3 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/40 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-medium">{cd.label}</div>
                      <div className="font-mono-tabular text-lg font-semibold">
                        {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleCountdown(cd.id)}
                        className="px-2.5 py-1 rounded border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-solid)]"
                      >
                        {cd.running ? 'Pause' : 'Start'}
                      </button>
                      <button
                        type="button"
                        onClick={() => resetCountdown(cd.id)}
                        className="px-2.5 py-1 rounded border border-[var(--cadence-border)]"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCountdown(cd.id)}
                        aria-label={`Delete ${cd.label}`}
                        className="p-1 text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="glass-panel p-5 space-y-4">
          <h3 className="font-display text-sm font-semibold">Study Alarms</h3>
          <div className="flex gap-2">
            <input
              type="time"
              value={alarmTime}
              onChange={(e) => setAlarmTime(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular"
            />
            <input
              type="text"
              value={alarmLabel}
              onChange={(e) => setAlarmLabel(e.target.value)}
              placeholder="Alarm label..."
              className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
            />
            <button
              type="button"
              onClick={() =>
                upsertAlarm({
                  id: `alm-${Date.now()}`,
                  time: alarmTime,
                  label: alarmLabel || 'Study Alarm',
                  days: [1, 2, 3, 4, 5],
                  enabled: true,
                  gentleWake: true,
                  soundType: 'warm-chord',
                })
              }
              className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
            >
              Add Alarm
            </button>
          </div>
          {activeWorkspace.alarms.length === 0 ? (
            <p className="text-xs text-[var(--cadence-text-muted)] py-4 text-center">
              No study alarms configured.
            </p>
          ) : (
            <ul className="space-y-2">
              {activeWorkspace.alarms.map((al) => (
                <li
                  key={al.id}
                  className="p-3 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/40 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-mono-tabular text-base font-semibold">{al.time}</div>
                    <div className="text-[var(--cadence-text-muted)]">{al.label}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      aria-label={`Toggle alarm ${al.label}`}
                      checked={al.enabled}
                      onChange={() => upsertAlarm({ ...al, enabled: !al.enabled })}
                    />
                    <button
                      type="button"
                      onClick={() => deleteAlarm(al.id)}
                      aria-label={`Delete alarm ${al.label}`}
                      className="p-1 text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Live Examination Countdowns */}
      <div className="glass-panel p-5 space-y-3">
        <h3 className="font-display text-sm font-semibold">Live Examination Countdowns</h3>
        {activeWorkspace.exams.filter((e) => e.date >= todayKey).length === 0 ? (
          <p className="text-xs text-[var(--cadence-text-muted)] py-4 text-center">
            No upcoming examinations scheduled. Add an exam in the Examinations view to display live countdowns here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activeWorkspace.exams
              .filter((e) => e.date >= todayKey)
              .map((ex) => {
                const targetMs = parseDateKey(ex.date).getTime() + 9 * 3600000;
                const diffSec = Math.max(0, Math.floor((targetMs - now.getTime()) / 1000));
                const days = Math.floor(diffSec / 86400);
                const hrs = Math.floor((diffSec % 86400) / 3600);
                const mins = Math.floor((diffSec % 3600) / 60);
                const secs = diffSec % 60;
                return (
                  <div key={ex.id} className="p-4 rounded-xl border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/40 space-y-1.5">
                    <div className="text-xs font-semibold truncate">{ex.title}</div>
                    <div className="text-[11px] text-[var(--cadence-text-muted)]">
                      {ex.examType} · {ex.date}
                    </div>
                    <div className="font-mono-tabular text-lg font-bold text-[var(--cadence-accent)]">
                      {days}d : {String(hrs).padStart(2, '0')}h : {String(mins).padStart(2, '0')}m :{' '}
                      {String(secs).padStart(2, '0')}s
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
};
