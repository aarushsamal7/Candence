import React, { useMemo, useState } from 'react';
import { CalendarCheck2, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryId, PriorityLevel, StudyEvent, SubjectPlanInput } from '../types';
import {
  findMissedStudyEvents,
  generateIntelligentSchedule,
  rescheduleMissedSession,
} from '../utils/studyScheduler';
import { toDateKey } from '../utils/calendarMath';

export const StudyPlannerView: React.FC = () => {
  const { activeWorkspace, updateSubjectPlans, upsertEvent, setActiveNav } = useApp();

  const todayKey = toDateKey(new Date());
  const [config, setConfig] = useState({
    startDate: todayKey,
    daysCount: 7,
    dailyStartTime: '08:00',
    dailyEndTime: '21:30',
    sessionMinutes: 60,
    breakMinutes: 15,
    maxDailyStudyHours: 5,
    avoidWeekends: false,
  });

  const [newSub, setNewSub] = useState<{
    category: CategoryId;
    chaptersText: string;
    targetHoursPerWeek: number;
    examDate: string;
    priority: PriorityLevel;
    includeRevision: boolean;
    includePractice: boolean;
  }>({
    category: 'chemistry',
    chaptersText: 'Thermodynamics, Equilibrium, Electrochemistry',
    targetHoursPerWeek: 4,
    examDate: '',
    priority: 'high',
    includeRevision: true,
    includePractice: true,
  });

  const [previewResult, setPreviewResult] = useState<ReturnType<typeof generateIntelligentSchedule> | null>(
    null
  );
  const [appliedCount, setAppliedCount] = useState<number | null>(null);

  const missedSessions = useMemo(
    () => findMissedStudyEvents(activeWorkspace.events, todayKey),
    [activeWorkspace.events, todayKey]
  );

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const chapters = newSub.chaptersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const plan: SubjectPlanInput = {
      id: `sp-${Date.now()}`,
      category: newSub.category,
      chapters: chapters.length > 0 ? chapters : ['Core Topics'],
      targetHoursPerWeek: Math.max(1, newSub.targetHoursPerWeek),
      examDate: newSub.examDate,
      priority: newSub.priority,
      includeRevision: newSub.includeRevision,
      includePractice: newSub.includePractice,
    };
    updateSubjectPlans([...activeWorkspace.subjectPlans, plan]);
  };

  const handleGenerate = () => {
    const res = generateIntelligentSchedule(
      activeWorkspace.subjectPlans,
      activeWorkspace.events.filter((e) => !e.isGenerated),
      config
    );
    setPreviewResult(res);
    setAppliedCount(null);
  };

  const handleApplyToCalendar = () => {
    if (!previewResult) return;
    previewResult.events.forEach((ev: StudyEvent) => upsertEvent(ev));
    setAppliedCount(previewResult.events.length);
  };

  const handleRescheduleMissed = (ev: StudyEvent) => {
    const moved = rescheduleMissedSession(ev, activeWorkspace.events, todayKey);
    if (moved) {
      upsertEvent(moved);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Subjects & Commitments */}
        <div className="lg:col-span-2 glass-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold">Subject Allocation &amp; Chapters</h2>
              <p className="text-xs text-[var(--cadence-text-muted)]">
                Configure target hours, chapters, and exam dates for automated conflict-free scheduling.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {activeWorkspace.subjectPlans.map((sp) => {
              const cat = activeWorkspace.categories.find((c) => c.id === sp.category);
              return (
                <div
                  key={sp.id}
                  className="p-3 rounded-xl border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/50 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat?.color ?? '#2563eb' }}
                      />
                      <span className="text-sm font-semibold">{cat?.label ?? sp.category}</span>
                      <span className="text-xs text-[var(--cadence-text-muted)]">
                        · {sp.targetHoursPerWeek}h/week · {sp.priority} priority
                      </span>
                    </div>
                    <div className="text-xs text-[var(--cadence-text-muted)] truncate">
                      Chapters: {sp.chapters.join(', ')}
                      {sp.examDate ? ` · Exam: ${sp.examDate}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateSubjectPlans(activeWorkspace.subjectPlans.filter((x) => x.id !== sp.id))
                    }
                    aria-label={`Remove ${cat?.label ?? sp.category}`}
                    className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--cadence-text-muted)] hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddSubject} className="pt-3 border-t border-[var(--cadence-border)] space-y-3">
            <h3 className="text-xs font-semibold">Add Subject to Study Plan</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <select
                aria-label="Subject category"
                value={newSub.category}
                onChange={(e) => setNewSub({ ...newSub, category: e.target.value as CategoryId })}
                className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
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
                type="number"
                min={1}
                max={40}
                value={newSub.targetHoursPerWeek}
                onChange={(e) => setNewSub({ ...newSub, targetHoursPerWeek: Number(e.target.value) })}
                aria-label="Weekly target hours"
                placeholder="Hours/week"
                className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular"
              />
              <input
                type="date"
                value={newSub.examDate}
                onChange={(e) => setNewSub({ ...newSub, examDate: e.target.value })}
                aria-label="Exam date"
                className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular"
              />
              <select
                aria-label="Subject priority"
                value={newSub.priority}
                onChange={(e) => setNewSub({ ...newSub, priority: e.target.value as PriorityLevel })}
                className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
                <option value="urgent">Urgent Priority</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={newSub.chaptersText}
                onChange={(e) => setNewSub({ ...newSub, chaptersText: e.target.value })}
                placeholder="Comma-separated chapters..."
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
              />
              <label className="flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={newSub.includeRevision}
                  onChange={(e) => setNewSub({ ...newSub, includeRevision: e.target.checked })}
                />
                Revision
              </label>
              <label className="flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={newSub.includePractice}
                  onChange={(e) => setNewSub({ ...newSub, includePractice: e.target.checked })}
                />
                Practice
              </label>
              <button
                type="submit"
                className="flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Add Subject
              </button>
            </div>
          </form>
        </div>

        {/* Right: Scheduler Parameters */}
        <div className="glass-panel p-5 space-y-4">
          <h2 className="font-display text-base font-semibold">Scheduling Rules</h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Start Date</label>
              <input
                type="date"
                value={config.startDate}
                onChange={(e) => setConfig({ ...config, startDate: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Plan Horizon (days)</label>
              <input
                type="number"
                min={1}
                max={30}
                value={config.daysCount}
                onChange={(e) => setConfig({ ...config, daysCount: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Day Window Start</label>
              <input
                type="time"
                value={config.dailyStartTime}
                onChange={(e) => setConfig({ ...config, dailyStartTime: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Day Window End</label>
              <input
                type="time"
                value={config.dailyEndTime}
                onChange={(e) => setConfig({ ...config, dailyEndTime: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Session (min)</label>
              <input
                type="number"
                min={25}
                max={120}
                step={5}
                value={config.sessionMinutes}
                onChange={(e) => setConfig({ ...config, sessionMinutes: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Break (min)</label>
              <input
                type="number"
                min={0}
                max={45}
                step={5}
                value={config.breakMinutes}
                onChange={(e) => setConfig({ ...config, breakMinutes: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <label className="block text-[var(--cadence-text-muted)]">
              Max Daily Study Density: <strong className="font-mono-tabular">{config.maxDailyStudyHours}h</strong>
            </label>
            <input
              type="range"
              min={1}
              max={10}
              value={config.maxDailyStudyHours}
              onChange={(e) => setConfig({ ...config, maxDailyStudyHours: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.avoidWeekends}
                onChange={(e) => setConfig({ ...config, avoidWeekends: e.target.checked })}
              />
              Keep weekends light (skip auto-scheduling on Sat/Sun)
            </label>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            className="w-full py-2.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-90"
          >
            <Sparkles className="w-4 h-4" />
            Generate Conflict-Free Timetable
          </button>
        </div>
      </div>

      {/* Generated Preview */}
      {previewResult && (
        <div className="glass-panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold">
                Generated Study Plan ({previewResult.events.length} blocks)
              </h3>
              <p className="text-xs text-[var(--cadence-text-muted)]">
                {(previewResult.totalStudyMinutes / 60).toFixed(1)}h focused study +{' '}
                {previewResult.totalBreakMinutes}m scheduled breaks · Zero conflicts with existing calendar events.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {appliedCount !== null ? (
                <button
                  type="button"
                  onClick={() => setActiveNav('calendar')}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium flex items-center gap-1.5"
                >
                  <CalendarCheck2 className="w-4 h-4" />
                  Applied {appliedCount} blocks — View Calendar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyToCalendar}
                  className="px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
                >
                  Apply All to Calendar
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto">
            {previewResult.events.map((ev) => {
              const cat = activeWorkspace.categories.find((c) => c.id === ev.category);
              return (
                <div
                  key={ev.id}
                  className="p-3 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/40 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{ev.title}</span>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat?.color ?? '#64748b' }}
                    />
                  </div>
                  <div className="font-mono-tabular text-[11px] text-[var(--cadence-text-muted)] mt-1">
                    {ev.date} · {ev.startTime}–{ev.endTime}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Missed Sessions Rescheduler */}
      <div className="glass-panel p-5 space-y-3">
        <h3 className="font-display text-sm font-semibold">
          Unfinished &amp; Missed Sessions ({missedSessions.length})
        </h3>
        {missedSessions.length === 0 ? (
          <p className="text-xs text-[var(--cadence-text-muted)]">
            You have no unfinished academic sessions from prior days.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--cadence-border)]">
            {missedSessions.map((m) => (
              <li key={m.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-medium">{m.title}</div>
                  <div className="text-[var(--cadence-text-muted)] font-mono-tabular">
                    Originally on {m.date} ({m.startTime}–{m.endTime})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRescheduleMissed(m)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] font-medium"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reschedule to Next Free Slot
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
