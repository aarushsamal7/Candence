import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { JournalEntry } from '../types';
import { toDateKey } from '../utils/calendarMath';

const MOODS: JournalEntry['mood'][] = ['calm', 'focused', 'energized', 'tired', 'reflective'];

export const JournalView: React.FC = () => {
  const { activeWorkspace, upsertJournal } = useApp();
  const todayKey = toDateKey(new Date());

  const [date, setDate] = useState(todayKey);
  const [title, setTitle] = useState('');
  const [mood, setMood] = useState<JournalEntry['mood']>('focused');
  const [highlights, setHighlights] = useState('');
  const [challenges, setChallenges] = useState('');
  const [tomorrowFocus, setTomorrowFocus] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !highlights.trim()) return;
    upsertJournal({
      id: `jr-${Date.now()}`,
      date,
      title: title.trim() || `Study Reflection · ${date}`,
      mood,
      studyHighlights: highlights.trim(),
      challenges: challenges.trim(),
      tomorrowFocus: tomorrowFocus.trim(),
      updatedAt: new Date().toISOString(),
    });
    setTitle('');
    setHighlights('');
    setChallenges('');
    setTomorrowFocus('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <form onSubmit={handleSave} className="lg:col-span-5 glass-panel p-5 space-y-4">
        <h2 className="font-display text-base font-semibold">New Study Reflection</h2>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block mb-1 text-[var(--cadence-text-muted)]">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
            />
          </div>
          <div>
            <label className="block mb-1 text-[var(--cadence-text-muted)]">Energy / Mood</label>
            <select
              value={mood}
              onChange={(e) => setMood(e.target.value as JournalEntry['mood'])}
              className="w-full px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] capitalize"
            >
              {MOODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs mb-1 text-[var(--cadence-text-muted)]">Entry Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="How did today's study flow?"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs mb-1 text-[var(--cadence-text-muted)]">
            Key Wins &amp; Concepts Mastered
          </label>
          <textarea
            rows={3}
            value={highlights}
            onChange={(e) => setHighlights(e.target.value)}
            placeholder="What clicked today?"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
          />
        </div>

        <div>
          <label className="block text-xs mb-1 text-[var(--cadence-text-muted)]">
            Friction &amp; Distractions
          </label>
          <textarea
            rows={2}
            value={challenges}
            onChange={(e) => setChallenges(e.target.value)}
            placeholder="What slowed you down?"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
          />
        </div>

        <div>
          <label className="block text-xs mb-1 text-[var(--cadence-text-muted)]">
            Top Priority for Tomorrow
          </label>
          <input
            type="text"
            value={tomorrowFocus}
            onChange={(e) => setTomorrowFocus(e.target.value)}
            placeholder="First 45-minute block tomorrow..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
          />
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Save Journal Entry
        </button>
      </form>

      <div className="lg:col-span-7 space-y-3">
        {activeWorkspace.journals.length === 0 ? (
          <div className="glass-panel p-8 text-center text-xs text-[var(--cadence-text-muted)]">
            Your study journal is empty. Log a reflection on the left to build your academic logbook.
          </div>
        ) : (
          activeWorkspace.journals.map((j) => (
            <article key={j.id} className="glass-panel p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">{j.title}</h3>
                <span className="font-mono-tabular text-xs text-[var(--cadence-text-muted)]">
                  {j.date} · {j.mood}
                </span>
              </div>
              {j.studyHighlights && (
                <p className="text-sm leading-relaxed">{j.studyHighlights}</p>
              )}
              {j.challenges && (
                <p className="text-xs text-[var(--cadence-text-muted)]">
                  Friction: {j.challenges}
                </p>
              )}
              {j.tomorrowFocus && (
                <p className="text-xs font-medium text-[var(--cadence-accent)]">
                  Next focus: {j.tomorrowFocus}
                </p>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
};
