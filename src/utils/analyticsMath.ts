import { CategoryId, FocusSessionRecord, HabitItem, StudyEvent, TaskItem } from '../types';
import { addDays, parseTimeToMinutes } from './calendarMath';

export interface DailyStudyStats {
  totalFocusMinutes: number;
  plannedStudyMinutes: number;
  actualEventMinutes: number;
  completedTasks: number;
  remainingTasks: number;
  focusSessionsCount: number;
  breakMinutes: number;
}

export function calculateDailyStats(
  dateKey: string,
  events: StudyEvent[],
  tasks: TaskItem[],
  focusSessions: FocusSessionRecord[]
): DailyStudyStats {
  const dayEvents = events.filter((e) => e.date === dateKey);
  const plannedStudyMinutes = dayEvents
    .filter((e) => e.calendarScope === 'academic' && e.category !== 'breaks')
    .reduce((sum, e) => sum + Math.max(0, parseTimeToMinutes(e.endTime) - parseTimeToMinutes(e.startTime)), 0);

  const actualEventMinutes = dayEvents
    .filter((e) => e.completed && e.category !== 'breaks')
    .reduce((sum, e) => sum + Math.max(0, parseTimeToMinutes(e.endTime) - parseTimeToMinutes(e.startTime)), 0);

  const daySessions = focusSessions.filter((s) => s.date === dateKey);
  const totalFocusMinutes = daySessions
    .filter((s) => s.mode === 'focus')
    .reduce((sum, s) => sum + s.actualMinutes, 0);

  const breakMinutes =
    daySessions
      .filter((s) => s.mode !== 'focus')
      .reduce((sum, s) => sum + s.actualMinutes, 0) +
    dayEvents
      .filter((e) => e.completed && e.category === 'breaks')
      .reduce((sum, e) => sum + Math.max(0, parseTimeToMinutes(e.endTime) - parseTimeToMinutes(e.startTime)), 0);

  const dayTasks = tasks.filter((t) => t.dueDate === dateKey);
  const completedTasks = dayTasks.filter((t) => t.completed).length;
  const remainingTasks = dayTasks.filter((t) => !t.completed).length;

  return {
    totalFocusMinutes,
    plannedStudyMinutes,
    actualEventMinutes,
    completedTasks,
    remainingTasks,
    focusSessionsCount: daySessions.filter((s) => s.mode === 'focus').length,
    breakMinutes,
  };
}

export interface SubjectDistributionItem {
  category: CategoryId;
  minutes: number;
  percentage: number;
}

export function calculateSubjectDistribution(
  focusSessions: FocusSessionRecord[],
  completedEvents: StudyEvent[]
): SubjectDistributionItem[] {
  const map = new Map<CategoryId, number>();

  for (const s of focusSessions) {
    if (s.mode !== 'focus') continue;
    map.set(s.subject, (map.get(s.subject) ?? 0) + s.actualMinutes);
  }

  for (const ev of completedEvents) {
    if (!ev.completed || ev.category === 'breaks' || ev.calendarScope !== 'academic') continue;
    const mins = Math.max(0, parseTimeToMinutes(ev.endTime) - parseTimeToMinutes(ev.startTime));
    map.set(ev.category, (map.get(ev.category) ?? 0) + mins);
  }

  const total = Array.from(map.values()).reduce((a, b) => a + b, 0);
  if (total === 0) return [];

  return Array.from(map.entries())
    .map(([category, minutes]) => ({
      category,
      minutes,
      percentage: Math.round((minutes / total) * 100),
    }))
    .sort((a, b) => b.minutes - a.minutes);
}

export interface WeeklyDayActivity {
  date: string;
  focusMinutes: number;
  plannedMinutes: number;
  completedTasks: number;
}

export function calculateRangeActivity(
  startDateKey: string,
  daysCount: number,
  events: StudyEvent[],
  tasks: TaskItem[],
  focusSessions: FocusSessionRecord[]
): WeeklyDayActivity[] {
  const res: WeeklyDayActivity[] = [];
  for (let i = 0; i < daysCount; i++) {
    const date = addDays(startDateKey, i);
    const stats = calculateDailyStats(date, events, tasks, focusSessions);
    res.push({
      date,
      focusMinutes: stats.totalFocusMinutes + stats.actualEventMinutes,
      plannedMinutes: stats.plannedStudyMinutes,
      completedTasks: tasks.filter((t) => t.completed && (t.completedAt?.slice(0, 10) === date || t.dueDate === date)).length,
    });
  }
  return res;
}

export function calculateHabitConsistency(habit: HabitItem, todayKey: string, lookbackDays = 30): number {
  if (lookbackDays <= 0) return 0;
  const startKey = addDays(todayKey, -(lookbackDays - 1));
  const count = habit.completedDates.filter((d) => d >= startKey && d <= todayKey).length;
  const expected = Math.max(1, Math.round((habit.targetDaysPerWeek / 7) * lookbackDays));
  return Math.min(100, Math.round((count / expected) * 100));
}

export function calculatePomodoroSummary(focusSessions: FocusSessionRecord[]) {
  const focusOnly = focusSessions.filter((s) => s.mode === 'focus');
  const completedSessions = focusOnly.filter((s) => s.completed).length;
  const interruptedSessions = focusOnly.filter((s) => s.interrupted).length;
  const totalMinutes = focusOnly.reduce((sum, s) => sum + s.actualMinutes, 0);
  const averageSessionMinutes = focusOnly.length > 0 ? Math.round(totalMinutes / focusOnly.length) : 0;
  return {
    totalMinutes,
    completedSessions,
    interruptedSessions,
    averageSessionMinutes,
  };
}
