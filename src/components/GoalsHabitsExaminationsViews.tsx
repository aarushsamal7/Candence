import React, { useState } from 'react';
import { Check, PauseCircle, PlayCircle, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryId, ExamItem, GoalItem, GoalPeriod, HabitItem } from '../types';
import { calculateHabitConsistency } from '../utils/analyticsMath';
import { addDays, parseDateKey, toDateKey } from '../utils/calendarMath';

const GOAL_PERIODS: GoalPeriod[] = [
  'daily',
  'weekly',
  'monthly',
  'academic',
  'subject',
  'chapter',
  'revision',
  'reading',
];

export const GoalsView: React.FC = () => {
  const { activeWorkspace, upsertGoal, deleteGoal } = useApp();
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState<GoalPeriod>('weekly');
  const [target, setTarget] = useState(5);
  const [unit, setUnit] = useState('hours');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const g: GoalItem = {
      id: `gl-${Date.now()}`,
      title: title.trim(),
      period,
      currentValue: 0,
      targetValue: Math.max(1, target),
      unit: unit || 'units',
      paused: false,
    };
    upsertGoal(g);
    setTitle('');
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleAdd} className="glass-panel p-4 flex flex-wrap gap-2.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Define academic or reading goal..."
          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        />
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as GoalPeriod)}
          className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs capitalize"
        >
          {GOAL_PERIODS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          value={target}
          onChange={(e) => setTarget(Number(e.target.value))}
          className="w-20 px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular"
        />
        <input
          type="text"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          placeholder="unit"
          className="w-24 px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        />
        <button
          type="submit"
          className="flex items-center gap-1 px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Add Goal
        </button>
      </form>

      {activeWorkspace.goals.length === 0 ? (
        <div className="glass-panel p-8 text-center text-xs text-[var(--cadence-text-muted)]">
          No study goals yet. Add a daily, weekly, or subject goal above to track your progress.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeWorkspace.goals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100));
            return (
              <div key={g.id} className={`glass-panel p-5 space-y-3 ${g.paused ? 'opacity-65' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">{g.title}</div>
                    <div className="text-xs text-[var(--cadence-text-muted)] capitalize">
                      {g.period} goal · {g.paused ? 'Paused (progress preserved)' : `${pct}% complete`}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => upsertGoal({ ...g, paused: !g.paused })}
                      title={g.paused ? 'Resume goal' : 'Pause goal without losing progress'}
                      className="p-1 rounded hover:bg-[var(--cadence-surface-muted)]"
                    >
                      {g.paused ? <PlayCircle className="w-4 h-4" /> : <PauseCircle className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGoal(g.id)}
                      aria-label={`Delete goal ${g.title}`}
                      className="p-1 text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="h-2 rounded-full bg-[var(--cadence-surface-muted)] overflow-hidden">
                  <div className="h-full bg-[var(--cadence-accent)]" style={{ width: `${pct}%` }} />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-tabular">
                    {g.currentValue} / {g.targetValue} {g.unit}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => upsertGoal({ ...g, currentValue: Math.max(0, g.currentValue - 1) })}
                      className="px-2 py-0.5 rounded border border-[var(--cadence-border)]"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => upsertGoal({ ...g, currentValue: g.currentValue + 1 })}
                      className="px-2 py-0.5 rounded border border-[var(--cadence-border)]"
                    >
                      +1
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const HabitsView: React.FC = () => {
  const { activeWorkspace, upsertHabit, deleteHabit, toggleHabitDate } = useApp();
  const todayKey = toDateKey(new Date());
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(todayKey, i - 6));

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Study Routine');
  const [targetDays, setTargetDays] = useState(5);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const h: HabitItem = {
      id: `hb-${Date.now()}`,
      title: title.trim(),
      category,
      targetDaysPerWeek: targetDays,
      completedDates: [],
      paused: false,
    };
    upsertHabit(h);
    setTitle('');
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleAdd} className="glass-panel p-4 flex flex-wrap gap-2.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add calming daily study habit..."
          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        />
        <input
          type="text"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Category"
          className="w-36 px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        />
        <select
          value={targetDays}
          onChange={(e) => setTargetDays(Number(e.target.value))}
          className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        >
          {[3, 4, 5, 6, 7].map((d) => (
            <option key={d} value={d}>
              {d} days/week
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="flex items-center gap-1 px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Add Habit
        </button>
      </form>

      <div className="glass-panel p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold">Weekly Habit Consistency</h3>
          <span className="text-xs text-[var(--cadence-text-muted)]">
            Flexible tracking — pause anytime without losing history
          </span>
        </div>

        {activeWorkspace.habits.length === 0 ? (
          <p className="text-xs text-[var(--cadence-text-muted)] py-6 text-center">
            No daily habits tracked yet. Add your first study routine above.
          </p>
        ) : (
          <div className="space-y-3">
            {activeWorkspace.habits.map((h) => {
              const pct = calculateHabitConsistency(h, todayKey, 14);
              return (
                <div
                  key={h.id}
                  className={`p-3.5 rounded-xl border border-[var(--cadence-border)] flex flex-wrap items-center justify-between gap-4 ${
                    h.paused ? 'opacity-60' : ''
                  }`}
                >
                  <div className="min-w-[180px]">
                    <div className="text-sm font-medium">{h.title}</div>
                    <div className="text-xs text-[var(--cadence-text-muted)]">
                      {h.category} · {h.targetDaysPerWeek}d/wk target · {pct}% 14-day rhythm
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {last7.map((dk) => {
                      const done = h.completedDates.includes(dk);
                      return (
                        <button
                          key={dk}
                          type="button"
                          onClick={() => toggleHabitDate(h.id, dk)}
                          title={dk}
                          className={`w-8 h-8 rounded-lg border text-[10px] font-mono-tabular flex flex-col items-center justify-center ${
                            done
                              ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-[var(--cadence-accent)]'
                              : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
                          }`}
                        >
                          <span>{parseDateKey(dk).toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
                          {done && <Check className="w-2.5 h-2.5" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => upsertHabit({ ...h, paused: !h.paused })}
                      className="px-2.5 py-1 rounded border border-[var(--cadence-border)] text-xs"
                    >
                      {h.paused ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHabit(h.id)}
                      aria-label={`Delete habit ${h.title}`}
                      className="p-1.5 text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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

export const ExaminationsView: React.FC = () => {
  const { activeWorkspace, upsertExam, deleteExam } = useApp();
  const todayKey = toDateKey(new Date());

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<CategoryId>('physics');
  const [date, setDate] = useState(addDays(todayKey, 14));
  const [examType, setExamType] = useState<ExamItem['examType']>('Unit Test');
  const [newChapter, setNewChapter] = useState<Record<string, string>>({});
  const [mockTitle, setMockTitle] = useState<Record<string, string>>({});
  const [mockScore, setMockScore] = useState<Record<string, number>>({});

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    upsertExam({
      id: `exm-${Date.now()}`,
      title: title.trim(),
      examType,
      subject,
      date,
      time: '09:00',
      location: 'Exam Hall',
      targetScore: '90%',
      chapters: [],
      mockTests: [],
      importantQuestions: [],
    });
    setTitle('');
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleCreateExam} className="glass-panel p-4 flex flex-wrap gap-2.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New examination or milestone..."
          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        />
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value as CategoryId)}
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
        <select
          value={examType}
          onChange={(e) => setExamType(e.target.value as ExamItem['examType'])}
          className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        >
          <option value="School Exam">School Exam</option>
          <option value="Unit Test">Unit Test</option>
          <option value="Final Exam">Final Exam</option>
          <option value="Competitive Exam">Competitive Exam</option>
          <option value="Assignment Milestone">Assignment Milestone</option>
        </select>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular"
        />
        <button
          type="submit"
          className="flex items-center gap-1 px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Add Exam
        </button>
      </form>

      {activeWorkspace.exams.length === 0 ? (
        <div className="glass-panel p-8 text-center text-xs text-[var(--cadence-text-muted)]">
          No examinations added yet. Add your upcoming tests or milestones above to track chapters and mock scores.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeWorkspace.exams.map((ex) => {
          const doneCh = ex.chapters.filter((c) => c.completed).length;
          const daysLeft = Math.max(
            0,
            Math.ceil((parseDateKey(ex.date).getTime() - parseDateKey(todayKey).getTime()) / 86400000)
          );
          return (
            <div key={ex.id} className="glass-panel p-5 space-y-4">
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-[var(--cadence-border)]">
                <div>
                  <h3 className="font-display text-base font-semibold">{ex.title}</h3>
                  <div className="text-xs text-[var(--cadence-text-muted)]">
                    {ex.examType} · {ex.date} ({daysLeft}d remaining) · Target {ex.targetScore}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteExam(ex.id)}
                  aria-label={`Delete exam ${ex.title}`}
                  className="p-1.5 text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Syllabus Chapters */}
              <div className="space-y-2">
                <div className="text-xs font-semibold">
                  Syllabus Chapters ({doneCh}/{ex.chapters.length})
                </div>
                {ex.chapters.map((ch) => (
                  <div key={ch.id} className="flex items-center justify-between gap-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ch.completed}
                        onChange={() =>
                          upsertExam({
                            ...ex,
                            chapters: ex.chapters.map((x) =>
                              x.id === ch.id ? { ...x, completed: !x.completed } : x
                            ),
                          })
                        }
                      />
                      <span className={ch.completed ? 'line-through opacity-60' : ''}>{ch.title}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        upsertExam({
                          ...ex,
                          chapters: ex.chapters.map((x) =>
                            x.id === ch.id ? { ...x, revisedCount: x.revisedCount + 1 } : x
                          ),
                        })
                      }
                      className="font-mono-tabular text-[11px] px-2 py-0.5 rounded border border-[var(--cadence-border)]"
                    >
                      Revised {ch.revisedCount}×
                    </button>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newChapter[ex.id] ?? ''}
                    onChange={(e) => setNewChapter({ ...newChapter, [ex.id]: e.target.value })}
                    placeholder="Add syllabus chapter..."
                    className="flex-1 px-2.5 py-1 rounded bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = (newChapter[ex.id] ?? '').trim();
                      if (!val) return;
                      upsertExam({
                        ...ex,
                        chapters: [
                          ...ex.chapters,
                          { id: `ch-${Date.now()}`, title: val, completed: false, revisedCount: 0, importantNotes: '' },
                        ],
                      });
                      setNewChapter({ ...newChapter, [ex.id]: '' });
                    }}
                    className="px-2.5 py-1 rounded border border-[var(--cadence-border)] text-xs"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Mock Test Performance Records */}
              <div className="space-y-2 pt-2 border-t border-[var(--cadence-border)]">
                <div className="text-xs font-semibold">Mock Test Records ({ex.mockTests.length})</div>
                {ex.mockTests.map((mk) => (
                  <div key={mk.id} className="flex justify-between text-xs font-mono-tabular">
                    <span>{mk.title}</span>
                    <span>
                      {mk.score}/{mk.maxScore}
                    </span>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={mockTitle[ex.id] ?? ''}
                    onChange={(e) => setMockTitle({ ...mockTitle, [ex.id]: e.target.value })}
                    placeholder="Mock test name..."
                    className="flex-1 px-2.5 py-1 rounded bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
                  />
                  <input
                    type="number"
                    value={mockScore[ex.id] ?? 80}
                    onChange={(e) => setMockScore({ ...mockScore, [ex.id]: Number(e.target.value) })}
                    className="w-16 px-2 py-1 rounded bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const t = (mockTitle[ex.id] ?? '').trim();
                      if (!t) return;
                      upsertExam({
                        ...ex,
                        mockTests: [
                          ...ex.mockTests,
                          {
                            id: `mk-${Date.now()}`,
                            title: t,
                            date: todayKey,
                            score: mockScore[ex.id] ?? 80,
                            maxScore: 100,
                            notes: '',
                          },
                        ],
                      });
                      setMockTitle({ ...mockTitle, [ex.id]: '' });
                    }}
                    className="px-2.5 py-1 rounded border border-[var(--cadence-border)] text-xs"
                  >
                    Log
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        </div>
      )}
    </div>
  );
};
