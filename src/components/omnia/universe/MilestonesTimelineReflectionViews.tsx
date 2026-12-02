import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Heart,
  Image as ImageIcon,
  Lock,
  Mail,
  Plus,
  Printer,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Unlock,
} from 'lucide-react';
import { useUniverse } from '../../../context/OmniaUniverseContext';
import { FutureLetter, LifeGoalItem, LifeTimelineEvent, ReflectionEntry } from '../../../types/omniaUniverse';

export const MilestonesView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [kindFilter, setKindFilter] = useState<'ALL' | LifeGoalItem['kind']>('ALL');
  const [showPrivate, setShowPrivate] = useState(true);
  const [celebratingTitle, setCelebratingTitle] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<LifeGoalItem['kind']>('Long-Term Goal');
  const [category, setCategory] = useState('Personal Growth');
  const [horizon, setHorizon] = useState('2027');
  const [isPrivate, setIsPrivate] = useState(false);
  const [journalDrafts, setJournalDrafts] = useState<Record<string, string>>({});

  const visibleGoals = useMemo(() => {
    return universe.lifeGoals
      .filter((g) => (kindFilter === 'ALL' ? true : g.kind === kindFilter))
      .filter((g) => (showPrivate ? true : !g.isPrivate));
  }, [universe.lifeGoals, kindFilter, showPrivate]);

  const completedThisYear = universe.lifeGoals.filter((g) => g.completed).length;

  const createGoal = () => {
    if (!title.trim()) return;
    const item: LifeGoalItem = {
      id: `lg-${Date.now()}`,
      title: title.trim(),
      kind,
      category: category.trim() || 'Life',
      horizon: horizon.trim() || '2027',
      progressPct: 0,
      completed: false,
      isPrivate,
      progressJournal: [],
    };
    setUniverse((prev) => ({ ...prev, lifeGoals: [item, ...prev.lifeGoals] }));
    setTitle('');
  };

  const toggleComplete = (goal: LifeGoalItem) => {
    const nextDone = !goal.completed;
    if (nextDone) {
      setCelebratingTitle(goal.title);
      window.setTimeout(() => setCelebratingTitle(null), 4000);
    }
    setUniverse((prev) => ({
      ...prev,
      lifeGoals: prev.lifeGoals.map((g) =>
        g.id === goal.id
          ? {
              ...g,
              completed: nextDone,
              progressPct: nextDone ? 100 : g.progressPct,
              completedDate: nextDone ? new Date().toISOString().slice(0, 10) : undefined,
            }
          : g
      ),
    }));
  };

  const attachGoalPhoto = (goalId: string, files: FileList | null) => {
    if (!files || !files[0]) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUniverse((prev) => ({
          ...prev,
          lifeGoals: prev.lifeGoals.map((g) => (g.id === goalId ? { ...g, photoPreviewUrl: reader.result as string } : g)),
        }));
      }
    };
    reader.readAsDataURL(files[0]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Goals & Life Milestones</h1>
          <p className="text-sm opacity-75">
            Long-term & short-term dreams, bucket list adventures, skills to learn, progress journals, and completion celebrations.
          </p>
        </div>

        <button
          onClick={() => setShowPrivate((v) => !v)}
          className="flex items-center gap-1.5 rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
        >
          {showPrivate ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {showPrivate ? 'Showing Private Goals' : 'Private Hidden'}
        </button>
      </div>

      {celebratingTitle && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-blue-500/20 p-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <Trophy className="h-6 w-6 text-amber-500" />
            <div>
              <div className="text-sm font-bold">Milestone Completed!</div>
              <div className="text-xs opacity-85">Celebration logged for: {celebratingTitle}</div>
            </div>
          </div>
          <Sparkles className="h-5 w-5 text-amber-500" />
        </div>
      )}

      {/* Annual Milestone Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="text-xs opacity-70">Active Dreams & Goals</div>
          <div className="mt-1 text-2xl font-bold">{universe.lifeGoals.filter((g) => !g.completed).length}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="text-xs opacity-70">Milestones Achieved</div>
          <div className="mt-1 text-2xl font-bold text-emerald-500">{completedThisYear}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="text-xs opacity-70">Avg Completion</div>
          <div className="mt-1 text-2xl font-bold">
            {universe.lifeGoals.length === 0
              ? 0
              : Math.round(universe.lifeGoals.reduce((a, b) => a + b.progressPct, 0) / universe.lifeGoals.length)}
            %
          </div>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            'ALL',
            'Long-Term Goal',
            'Short-Term Goal',
            'Bucket List',
            'Experience',
            'Skill',
            'Place to Visit',
            'Thing to Create',
          ] as const
        ).map((k) => (
          <button
            key={k}
            onClick={() => setKindFilter(k)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              kindFilter === k ? 'bg-blue-600 text-white' : 'border border-slate-500/20 bg-[var(--omnia-card)]'
            }`}
          >
            {k === 'ALL' ? 'All Milestones' : k}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Creator */}
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3 h-fit">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Target className="h-4 w-4 text-blue-500" /> Add Goal or Bucket List Item
          </h2>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Dream, skill, or milestone..."
            className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as LifeGoalItem['kind'])}
            className="w-full rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-sm"
          >
            <option value="Long-Term Goal">Long-Term Goal</option>
            <option value="Short-Term Goal">Short-Term Goal</option>
            <option value="Bucket List">Bucket List</option>
            <option value="Experience">Experience to Try</option>
            <option value="Skill">Skill to Learn</option>
            <option value="Place to Visit">Place to Visit</option>
            <option value="Thing to Create">Thing to Create</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-xs"
            />
            <input
              value={horizon}
              onChange={(e) => setHorizon(e.target.value)}
              placeholder="Target year"
              className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
            Private personal goal
          </label>
          <button
            onClick={createGoal}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Save Milestone
          </button>
        </div>

        {/* Cards */}
        <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
          {visibleGoals.map((goal) => (
            <div key={goal.id} className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-3">
              {goal.photoPreviewUrl && (
                <img src={goal.photoPreviewUrl} alt={goal.title} className="h-32 w-full rounded-xl object-cover" />
              )}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-blue-500">
                    {goal.kind} · {goal.horizon}
                  </div>
                  <h3 className={`mt-0.5 text-sm font-bold ${goal.completed ? 'text-emerald-500' : ''}`}>
                    {goal.title}
                  </h3>
                </div>
                <button
                  onClick={() => toggleComplete(goal)}
                  className={`rounded-lg p-1.5 ${
                    goal.completed ? 'bg-emerald-500 text-white' : 'bg-slate-500/15 hover:bg-emerald-500/20'
                  }`}
                  title="Mark completed"
                >
                  <CheckCircle2 className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="opacity-70">Progress</span>
                  <span className="font-bold">{goal.progressPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={goal.progressPct}
                  onChange={(e) => {
                    const pct = Number(e.target.value);
                    setUniverse((prev) => ({
                      ...prev,
                      lifeGoals: prev.lifeGoals.map((g) => (g.id === goal.id ? { ...g, progressPct: pct } : g)),
                    }));
                  }}
                  className="w-full"
                />
              </div>

              {goal.progressJournal.length > 0 && (
                <div className="space-y-1 rounded-xl bg-slate-500/10 p-2.5 text-xs">
                  {goal.progressJournal.slice(-2).map((pj) => (
                    <div key={pj.id}>
                      <span className="opacity-60">{pj.date}:</span> {pj.note}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-1.5">
                <input
                  value={journalDrafts[goal.id] || ''}
                  onChange={(e) => setJournalDrafts((prev) => ({ ...prev, [goal.id]: e.target.value }))}
                  placeholder="Progress journal note..."
                  className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2.5 py-1 text-xs"
                />
                <button
                  onClick={() => {
                    const txt = (journalDrafts[goal.id] || '').trim();
                    if (!txt) return;
                    setUniverse((prev) => ({
                      ...prev,
                      lifeGoals: prev.lifeGoals.map((g) =>
                        g.id === goal.id
                          ? {
                              ...g,
                              progressJournal: [
                                ...g.progressJournal,
                                { id: `pg-${Date.now()}`, date: new Date().toISOString().slice(0, 10), note: txt },
                              ],
                            }
                          : g
                      ),
                    }));
                    setJournalDrafts((prev) => ({ ...prev, [goal.id]: '' }));
                  }}
                  className="rounded-lg bg-slate-500/20 px-2.5 py-1 text-xs font-semibold"
                >
                  Log
                </button>
                <label className="cursor-pointer rounded-lg bg-slate-500/20 p-1.5 hover:bg-slate-500/30" title="Attach photo">
                  <ImageIcon className="h-3.5 w-3.5" />
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => attachGoalPhoto(goal.id, e.target.files)} />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const LifeTimelineView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [showPrivate, setShowPrivate] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | LifeTimelineEvent['category']>('ALL');

  const [year, setYear] = useState('2026');
  const [date, setDate] = useState('2026-12-01');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<LifeTimelineEvent['category']>('Achievement');
  const [description, setDescription] = useState('');
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | undefined>(undefined);
  const [isPrivate, setIsPrivate] = useState(false);

  const sortedEvents = useMemo(() => {
    return universe.timelineEvents
      .filter((e) => (showPrivate ? true : !e.isPrivate))
      .filter((e) => (categoryFilter === 'ALL' ? true : e.category === categoryFilter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [universe.timelineEvents, showPrivate, categoryFilter]);

  const groupedByYear = useMemo(() => {
    const map = new Map<string, LifeTimelineEvent[]>();
    for (const ev of sortedEvents) {
      const yr = ev.year || ev.date.slice(0, 4);
      const list = map.get(yr) ?? [];
      list.push(ev);
      map.set(yr, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [sortedEvents]);

  const addTimelineEvent = () => {
    if (!title.trim()) return;
    const ev: LifeTimelineEvent = {
      id: `lte-${Date.now()}`,
      year: year.trim() || date.slice(0, 4),
      date,
      title: title.trim(),
      category,
      description: description.trim(),
      photoPreviewUrl,
      isPrivate,
    };
    setUniverse((prev) => ({ ...prev, timelineEvents: [ev, ...prev.timelineEvents] }));
    setTitle('');
    setDescription('');
    setPhotoPreviewUrl(undefined);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Profile & Life Timeline</h1>
          <p className="text-sm opacity-75">
            Chronological biography across childhood, school years, certificates, achievements, and special occasions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={universe.timelineTheme}
            onChange={(e) =>
              setUniverse((prev) => ({ ...prev, timelineTheme: e.target.value as 'classic' | 'editorial' | 'glass' }))
            }
            className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
          >
            <option value="glass">Liquid Glass Theme</option>
            <option value="editorial">Editorial Print</option>
            <option value="classic">Classic Chronicle</option>
          </select>
          <button
            onClick={() => setShowPrivate((v) => !v)}
            className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
          >
            {showPrivate ? 'Showing Private' : 'Private Hidden'}
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Printer className="h-3.5 w-3.5" /> Export Timeline
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          ['ALL', 'Childhood', 'School Years', 'Achievement', 'Certificate', 'Personal Milestone', 'Special Occasion'] as const
        ).map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              categoryFilter === cat ? 'bg-blue-600 text-white' : 'border border-slate-500/20 bg-[var(--omnia-card)]'
            }`}
          >
            {cat === 'ALL' ? 'All Chapters' : cat}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3 h-fit">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Award className="h-4 w-4 text-amber-500" /> Add Life Chapter / Certificate
          </h2>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Milestone or certificate title"
            className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="Year (e.g., 2024)"
              className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setYear(e.target.value.slice(0, 4));
              }}
              className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as LifeTimelineEvent['category'])}
            className="w-full rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-sm"
          >
            <option value="Childhood">Childhood</option>
            <option value="School Years">School Years</option>
            <option value="Achievement">Achievement</option>
            <option value="Certificate">Certificate</option>
            <option value="Personal Milestone">Personal Milestone</option>
            <option value="Special Occasion">Special Occasion</option>
          </select>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Story, context, or certificate details..."
            className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
          />
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-500/35 px-3 py-2 text-xs">
            <ImageIcon className="h-4 w-4 text-blue-500" />
            <span>{photoPreviewUrl ? 'Photo Attached ✓' : 'Attach Photo or Certificate Scan'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const r = new FileReader();
                r.onload = () => typeof r.result === 'string' && setPhotoPreviewUrl(r.result);
                r.readAsDataURL(f);
              }}
            />
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
            Keep private on personal timeline
          </label>
          <button
            onClick={addTimelineEvent}
            className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            Add to Timeline
          </button>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {groupedByYear.map(([yr, events]) => (
            <div key={yr} className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-xl bg-blue-600/15 px-3 py-1 text-sm font-bold text-blue-500">
                <Flag className="h-3.5 w-3.5" /> {yr}
              </div>
              <div className="space-y-3 pl-3">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className={`rounded-2xl border p-4 backdrop-blur-xl ${
                      universe.timelineTheme === 'editorial'
                        ? 'border-amber-500/25 bg-amber-50/10 font-serif'
                        : universe.timelineTheme === 'classic'
                          ? 'border-slate-500/30 bg-slate-500/5'
                          : 'border-slate-500/20 bg-[var(--omnia-card)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-amber-500">
                          {ev.category} · {ev.date}
                        </div>
                        <h3 className="mt-0.5 text-base font-bold">{ev.title}</h3>
                      </div>
                      <button
                        onClick={() =>
                          setUniverse((prev) => ({
                            ...prev,
                            timelineEvents: prev.timelineEvents.filter((x) => x.id !== ev.id),
                          }))
                        }
                        className="rounded-lg p-1 opacity-60 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {ev.description && <p className="mt-1.5 text-sm opacity-80">{ev.description}</p>}
                    {ev.photoPreviewUrl && (
                      <img src={ev.photoPreviewUrl} alt={ev.title} className="mt-3 max-h-48 rounded-xl object-cover" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ReflectionView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [tab, setTab] = useState<'reflections' | 'letters' | 'principles'>('reflections');
  const [privateBlur, setPrivateBlur] = useState(false);
  const [earlyPreviewIds, setEarlyPreviewIds] = useState<Record<string, boolean>>({});

  const [refKind, setRefKind] = useState<ReflectionEntry['kind']>('Daily Reflection');
  const [refTitle, setRefTitle] = useState('');
  const [refBody, setRefBody] = useState('');
  const [gratitudeCsv, setGratitudeCsv] = useState('');
  const [refPrivate, setRefPrivate] = useState(false);

  const [letTitle, setLetTitle] = useState('');
  const [letKind, setLetKind] = useState<FutureLetter['kind']>('Future Self');
  const [letUnlockDate, setLetUnlockDate] = useState('2027-12-01');
  const [letBody, setLetBody] = useState('');

  const [newPrinciple, setNewPrinciple] = useState('');
  const [newLesson, setNewLesson] = useState('');

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Reflection & Self-Expression</h1>
          <p className="text-sm opacity-75">
            Daily & seasonal reviews, gratitude logs, time-locked letters to your future self, unsent letters, and personal principles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setPrivateBlur((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
          >
            {privateBlur ? <Lock className="h-3.5 w-3.5 text-amber-500" /> : <Unlock className="h-3.5 w-3.5" />}
            {privateBlur ? 'Private Blur Active' : 'Private Writing Mode'}
          </button>

          <div className="flex rounded-xl bg-slate-500/10 p-1 text-xs font-semibold">
            {(
              [
                ['reflections', 'Reflections & Gratitude'],
                ['letters', 'Future & Unsent Letters'],
                ['principles', 'Principles & Lessons'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`rounded-lg px-3 py-1.5 ${tab === id ? 'bg-blue-600 text-white' : 'opacity-75'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'reflections' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3 h-fit">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Heart className="h-4 w-4 text-rose-500" /> Write Reflection
            </h2>
            <select
              value={refKind}
              onChange={(e) => setRefKind(e.target.value as ReflectionEntry['kind'])}
              className="w-full rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-sm"
            >
              <option value="Daily Reflection">Daily Reflection</option>
              <option value="Weekly Review">Weekly Review</option>
              <option value="Monthly Review">Monthly Review</option>
              <option value="Gratitude">Gratitude</option>
              <option value="Achievement & Challenge">Achievement & Challenge</option>
              <option value="Free Thought">Free Thought</option>
            </select>
            <input
              value={refTitle}
              onChange={(e) => setRefTitle(e.target.value)}
              placeholder="Headline"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <textarea
              rows={4}
              value={refBody}
              onChange={(e) => setRefBody(e.target.value)}
              placeholder="Honest thoughts, lessons, or moments..."
              className={`w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm ${
                privateBlur ? 'blur-[2px] focus:blur-none' : ''
              }`}
            />
            <input
              value={gratitudeCsv}
              onChange={(e) => setGratitudeCsv(e.target.value)}
              placeholder="Gratitude items (comma separated)"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-xs"
            />
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={refPrivate} onChange={(e) => setRefPrivate(e.target.checked)} />
              Mark reflection as private
            </label>
            <button
              onClick={() => {
                if (!refTitle.trim() && !refBody.trim()) return;
                const entry: ReflectionEntry = {
                  id: `ref-${Date.now()}`,
                  kind: refKind,
                  date: todayIso,
                  title: refTitle.trim() || refKind,
                  body: refBody.trim(),
                  gratitudeItems: gratitudeCsv
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                  isPrivate: refPrivate,
                };
                setUniverse((prev) => ({ ...prev, reflections: [entry, ...prev.reflections] }));
                setRefTitle('');
                setRefBody('');
                setGratitudeCsv('');
              }}
              className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Save Reflection
            </button>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {universe.reflections.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-blue-500">
                    {r.kind} · {r.date}
                  </span>
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({ ...prev, reflections: prev.reflections.filter((x) => x.id !== r.id) }))
                    }
                    className="opacity-60 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <h3 className="mt-1 text-base font-bold">{r.title}</h3>
                <p className={`mt-1.5 text-sm leading-relaxed opacity-85 ${privateBlur && r.isPrivate ? 'blur-sm' : ''}`}>
                  {r.body}
                </p>
                {r.gratitudeItems.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.gratitudeItems.map((g, idx) => (
                      <span key={idx} className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 text-xs text-emerald-600 dark:text-emerald-300">
                        {g}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'letters' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3 h-fit">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Mail className="h-4 w-4 text-indigo-500" /> Seal a Time-Capsule Letter
            </h2>
            <select
              value={letKind}
              onChange={(e) => setLetKind(e.target.value as FutureLetter['kind'])}
              className="w-full rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-sm"
            >
              <option value="Future Self">Letter to Future Self</option>
              <option value="Unsent Letter">Unsent Letter (Private Release)</option>
            </select>
            <input
              value={letTitle}
              onChange={(e) => setLetTitle(e.target.value)}
              placeholder="Letter title"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            {letKind === 'Future Self' && (
              <div>
                <label className="text-xs opacity-70">Unlock Date</label>
                <input
                  type="date"
                  value={letUnlockDate}
                  onChange={(e) => setLetUnlockDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
                />
              </div>
            )}
            <textarea
              rows={5}
              value={letBody}
              onChange={(e) => setLetBody(e.target.value)}
              placeholder="Dear Future Me..."
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <button
              onClick={() => {
                if (!letTitle.trim() || !letBody.trim()) return;
                const next: FutureLetter = {
                  id: `fl-${Date.now()}`,
                  title: letTitle.trim(),
                  kind: letKind,
                  writtenAt: todayIso,
                  unlockDate: letKind === 'Future Self' ? letUnlockDate : undefined,
                  body: letBody.trim(),
                  isPrivate: true,
                };
                setUniverse((prev) => ({ ...prev, futureLetters: [next, ...prev.futureLetters] }));
                setLetTitle('');
                setLetBody('');
              }}
              className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Seal Letter
            </button>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {universe.futureLetters.map((fl) => {
              const isDateLocked = Boolean(fl.unlockDate && fl.unlockDate > todayIso);
              const revealed = !isDateLocked || Boolean(earlyPreviewIds[fl.id]);
              return (
                <div key={fl.id} className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-indigo-500">
                      {fl.kind} · Written {fl.writtenAt}
                      {fl.unlockDate ? ` · Unlocks ${fl.unlockDate}` : ''}
                    </span>
                    {isDateLocked && (
                      <button
                        onClick={() => setEarlyPreviewIds((prev) => ({ ...prev, [fl.id]: !prev[fl.id] }))}
                        className="flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-600 dark:text-amber-300"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {earlyPreviewIds[fl.id] ? 'Reseal Capsule' : 'Peek Early'}
                      </button>
                    )}
                  </div>
                  <h3 className="mt-1 text-base font-bold">{fl.title}</h3>
                  {revealed ? (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed opacity-85">{fl.body}</p>
                  ) : (
                    <div className="mt-3 rounded-xl border border-dashed border-indigo-500/35 bg-indigo-500/5 p-4 text-xs opacity-80">
                      Sealed until <strong>{fl.unlockDate}</strong>. Click "Peek Early" above if you want to open this capsule early.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'principles' && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3">
            <h2 className="text-base font-bold">Personal Principles & Values</h2>
            <div className="flex gap-2">
              <input
                value={newPrinciple}
                onChange={(e) => setNewPrinciple(e.target.value)}
                placeholder="Add guiding principle..."
                className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <button
                onClick={() => {
                  if (!newPrinciple.trim()) return;
                  setUniverse((prev) => ({ ...prev, personalPrinciples: [newPrinciple.trim(), ...prev.personalPrinciples] }));
                  setNewPrinciple('');
                }}
                className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                Add
              </button>
            </div>
            <div className="space-y-2">
              {universe.personalPrinciples.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-xl border border-slate-500/15 bg-slate-500/5 p-3 text-sm">
                  <span>{p}</span>
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        personalPrinciples: prev.personalPrinciples.filter((_, i) => i !== idx),
                      }))
                    }
                    className="opacity-60 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3">
            <h2 className="text-base font-bold">Life Lessons Archive</h2>
            <div className="flex gap-2">
              <input
                value={newLesson}
                onChange={(e) => setNewLesson(e.target.value)}
                placeholder="Record a hard-earned life lesson..."
                className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <button
                onClick={() => {
                  if (!newLesson.trim()) return;
                  setUniverse((prev) => ({ ...prev, lifeLessons: [newLesson.trim(), ...prev.lifeLessons] }));
                  setNewLesson('');
                }}
                className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                Add
              </button>
            </div>
            <div className="space-y-2">
              {universe.lifeLessons.map((l, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-xl border border-slate-500/15 bg-slate-500/5 p-3 text-sm">
                  <span>{l}</span>
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        lifeLessons: prev.lifeLessons.filter((_, i) => i !== idx),
                      }))
                    }
                    className="opacity-60 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
