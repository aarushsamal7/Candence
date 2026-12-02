import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  calculateDailyStats,
  calculatePomodoroSummary,
  calculateRangeActivity,
  calculateSubjectDistribution,
} from '../utils/analyticsMath';
import { addDays, getWeekDates, toDateKey } from '../utils/calendarMath';

export const AnalyticsView: React.FC = () => {
  const { activeWorkspace, settings } = useApp();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const todayKey = toDateKey(new Date());

  const daily = useMemo(
    () =>
      calculateDailyStats(
        todayKey,
        activeWorkspace.events,
        activeWorkspace.tasks,
        activeWorkspace.focusSessions
      ),
    [todayKey, activeWorkspace]
  );

  const weekDates = useMemo(
    () => getWeekDates(todayKey, settings.firstDayOfWeek),
    [todayKey, settings.firstDayOfWeek]
  );

  const activity = useMemo(() => {
    if (period === 'daily') {
      return calculateRangeActivity(
        todayKey,
        1,
        activeWorkspace.events,
        activeWorkspace.tasks,
        activeWorkspace.focusSessions
      );
    }
    if (period === 'weekly') {
      return calculateRangeActivity(
        weekDates[0],
        7,
        activeWorkspace.events,
        activeWorkspace.tasks,
        activeWorkspace.focusSessions
      );
    }
    return calculateRangeActivity(
      addDays(todayKey, -27),
      28,
      activeWorkspace.events,
      activeWorkspace.tasks,
      activeWorkspace.focusSessions
    );
  }, [period, todayKey, weekDates, activeWorkspace]);

  const subjectDist = useMemo(
    () => calculateSubjectDistribution(activeWorkspace.focusSessions, activeWorkspace.events),
    [activeWorkspace.focusSessions, activeWorkspace.events]
  );

  const pom = useMemo(
    () => calculatePomodoroSummary(activeWorkspace.focusSessions),
    [activeWorkspace.focusSessions]
  );

  const heatmapDays = useMemo(
    () =>
      calculateRangeActivity(
        addDays(todayKey, -27),
        28,
        activeWorkspace.events,
        activeWorkspace.tasks,
        activeWorkspace.focusSessions
      ),
    [todayKey, activeWorkspace]
  );

  const totalActualMins = activity.reduce((s, d) => s + d.focusMinutes, 0);
  const totalPlannedMins = activity.reduce((s, d) => s + d.plannedMinutes, 0);
  const maxBarMins = Math.max(60, ...activity.map((d) => Math.max(d.focusMinutes, d.plannedMinutes)));
  const completionRate =
    totalPlannedMins > 0 ? Math.min(100, Math.round((totalActualMins / totalPlannedMins) * 100)) : 0;

  return (
    <div className="space-y-5">
      {/* Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold">Academic Analytics</h2>
          <p className="text-xs text-[var(--cadence-text-muted)]">
            Calculated live from your recorded Pomodoro sessions, completed events, and tasks.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]">
          {(['daily', 'weekly', 'monthly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
                period === p
                  ? 'bg-[var(--cadence-surface-solid)] shadow-xs'
                  : 'text-[var(--cadence-text-muted)]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-4">
          <div className="text-xs text-[var(--cadence-text-muted)]">Actual Study ({period})</div>
          <div className="font-mono-tabular text-2xl font-bold mt-1">
            {(totalActualMins / 60).toFixed(1)}h
          </div>
          <div className="text-[11px] text-[var(--cadence-text-muted)] mt-0.5">
            {totalActualMins} recorded minutes
          </div>
        </div>
        <div className="glass-panel p-4">
          <div className="text-xs text-[var(--cadence-text-muted)]">Planned Study ({period})</div>
          <div className="font-mono-tabular text-2xl font-bold mt-1">
            {(totalPlannedMins / 60).toFixed(1)}h
          </div>
          <div className="text-[11px] text-[var(--cadence-text-muted)] mt-0.5">
            {completionRate}% plan adherence
          </div>
        </div>
        <div className="glass-panel p-4">
          <div className="text-xs text-[var(--cadence-text-muted)]">Focus Sessions</div>
          <div className="font-mono-tabular text-2xl font-bold mt-1">{pom.completedSessions}</div>
          <div className="text-[11px] text-[var(--cadence-text-muted)] mt-0.5">
            Avg {pom.averageSessionMinutes}m · {daily.breakMinutes}m breaks today
          </div>
        </div>
        <div className="glass-panel p-4">
          <div className="text-xs text-[var(--cadence-text-muted)]">Today Tasks</div>
          <div className="font-mono-tabular text-2xl font-bold mt-1">
            {daily.completedTasks} / {daily.completedTasks + daily.remainingTasks}
          </div>
          <div className="text-[11px] text-[var(--cadence-text-muted)] mt-0.5">
            {daily.remainingTasks} remaining
          </div>
        </div>
      </div>

      {/* Charts Row: Planned vs Actual Bar Chart + Subject Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-panel p-5 space-y-4">
          <h3 className="font-display text-sm font-semibold">
            Planned vs Actual Study Minutes ({period})
          </h3>
          <div className="h-52 flex items-end gap-1.5 pt-4">
            {activity.map((d) => {
              const actualH = Math.round((d.focusMinutes / maxBarMins) * 100);
              const plannedH = Math.round((d.plannedMinutes / maxBarMins) * 100);
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-0.5 h-full">
                    <div
                      className="w-2.5 sm:w-3 rounded-t bg-[var(--cadence-border)]"
                      style={{ height: `${Math.max(4, plannedH)}%` }}
                      title={`${d.date} Planned: ${d.plannedMinutes}m`}
                    />
                    <div
                      className="w-2.5 sm:w-3 rounded-t bg-[var(--cadence-accent)]"
                      style={{ height: `${Math.max(4, actualH)}%` }}
                      title={`${d.date} Actual: ${d.focusMinutes}m`}
                    />
                  </div>
                  <span className="font-mono-tabular text-[10px] text-[var(--cadence-text-muted)]">
                    {d.date.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[var(--cadence-text-muted)]">
            <span>■ Accent: Actual recorded study</span>
            <span>■ Muted: Planned academic schedule</span>
          </div>
        </div>

        <div className="lg:col-span-5 glass-panel p-5 space-y-4">
          <h3 className="font-display text-sm font-semibold">Subject Time Distribution</h3>
          {subjectDist.length === 0 ? (
            <p className="text-xs text-[var(--cadence-text-muted)] py-10 text-center">
              Complete a Pomodoro session or calendar study block to see your real subject breakdown.
            </p>
          ) : (
            <div className="space-y-3">
              {subjectDist.map((item) => {
                const cat = activeWorkspace.categories.find((c) => c.id === item.category);
                return (
                  <div key={item.category} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="font-medium">{cat?.label ?? item.category}</span>
                      <span className="font-mono-tabular text-[var(--cadence-text-muted)]">
                        {item.minutes}m ({item.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--cadence-surface-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.percentage}%`,
                          backgroundColor: cat?.color ?? 'var(--cadence-accent)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 28-Day Study Consistency Heatmap */}
      <div className="glass-panel p-5 space-y-3">
        <h3 className="font-display text-sm font-semibold">28-Day Study Consistency Heatmap</h3>
        <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
          {heatmapDays.map((d) => {
            const mins = d.focusMinutes;
            const opacity = mins === 0 ? 0.08 : mins < 30 ? 0.3 : mins < 90 ? 0.6 : 0.95;
            return (
              <div
                key={d.date}
                title={`${d.date}: ${mins}m studied`}
                className="h-8 rounded-md border border-[var(--cadence-border)] flex items-center justify-center font-mono-tabular text-[10px]"
                style={{
                  backgroundColor: `color-mix(in srgb, var(--cadence-accent) ${Math.round(
                    opacity * 100
                  )}%, transparent)`,
                }}
              >
                {d.date.slice(8)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
