import React, { useEffect, useState } from 'react';
import { AlertTriangle, Copy, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryId, PriorityLevel, RecurrenceType, StudyEvent } from '../types';
import { detectConflicts, expandRecurringEvents } from '../utils/calendarMath';

export const EventModal: React.FC = () => {
  const {
    eventModalOpen,
    editingEvent,
    closeEventModal,
    upsertEvent,
    deleteEvent,
    duplicateEvent,
    activeWorkspace,
  } = useApp();

  const [form, setForm] = useState<StudyEvent | null>(null);
  const [newSubtask, setNewSubtask] = useState('');
  const [newAttachment, setNewAttachment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(editingEvent ? { ...editingEvent } : null);
    setError('');
  }, [editingEvent]);

  if (!eventModalOpen || !form) return null;

  const isExisting = activeWorkspace.events.some((e) => e.id === form.id);

  // Live conflict detection for this date
  const dayInstances = expandRecurringEvents(
    activeWorkspace.events.filter((e) => e.id !== form.id),
    form.date,
    form.date
  );
  const potentialConflicts = detectConflicts([...dayInstances, form]).filter(
    (c) => c.eventAId === form.id || c.eventBId === form.id
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Please enter an event title.');
      return;
    }
    if (form.endTime <= form.startTime) {
      setError('End time must be after start time.');
      return;
    }
    upsertEvent({ ...form, title: form.title.trim() });
    closeEventModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={closeEventModal}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-label={isExisting ? 'Edit Study Event' : 'Create Study Event'}
        className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto glass-panel bg-[var(--cadence-surface-solid)] shadow-2xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[var(--cadence-border)]">
          <h2 className="font-display text-lg font-semibold">
            {isExisting ? 'Edit Calendar Event' : 'New Calendar Event'}
          </h2>
          <button
            type="button"
            onClick={closeEventModal}
            aria-label="Close event dialog"
            className="p-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {potentialConflicts.length > 0 && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Schedule conflict detected: overlaps by {potentialConflicts[0].overlapMinutes} minutes
                with another event on {form.date}.
              </span>
            </div>
          )}

          <div>
            <label htmlFor="ev-title" className="block text-xs font-medium mb-1">
              Event Title
            </label>
            <input
              id="ev-title"
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Quantum Mechanics Problem Session"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="ev-date" className="block text-xs font-medium mb-1">
                Date
              </label>
              <input
                id="ev-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="ev-start" className="block text-xs font-medium mb-1">
                Start Time
              </label>
              <input
                id="ev-start"
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="ev-end" className="block text-xs font-medium mb-1">
                End Time
              </label>
              <input
                id="ev-end"
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm font-mono-tabular"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="ev-cat" className="block text-xs font-medium mb-1">
                Category
              </label>
              <select
                id="ev-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as CategoryId })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
              >
                {activeWorkspace.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ev-scope" className="block text-xs font-medium mb-1">
                Calendar Scope
              </label>
              <select
                id="ev-scope"
                value={form.calendarScope}
                onChange={(e) =>
                  setForm({ ...form, calendarScope: e.target.value as 'academic' | 'personal' })
                }
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
              >
                <option value="academic">Academic Calendar</option>
                <option value="personal">Personal Calendar</option>
              </select>
            </div>

            <div>
              <label htmlFor="ev-priority" className="block text-xs font-medium mb-1">
                Priority
              </label>
              <select
                id="ev-priority"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="ev-recurrence" className="block text-xs font-medium mb-1">
                Repeat Schedule
              </label>
              <select
                id="ev-recurrence"
                value={form.recurrence}
                onChange={(e) => setForm({ ...form, recurrence: e.target.value as RecurrenceType })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekdays">Every Weekday (Mon–Fri)</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <div>
              <label htmlFor="ev-reminder" className="block text-xs font-medium mb-1">
                Reminder
              </label>
              <select
                id="ev-reminder"
                value={form.reminderMinutes}
                onChange={(e) => setForm({ ...form, reminderMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
              >
                <option value={0}>No reminder</option>
                <option value={5}>5 minutes before</option>
                <option value={10}>10 minutes before</option>
                <option value={15}>15 minutes before</option>
                <option value={30}>30 minutes before</option>
                <option value={60}>1 hour before</option>
              </select>
            </div>

            <div>
              <label htmlFor="ev-color" className="block text-xs font-medium mb-1">
                Custom Color Override
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="ev-color"
                  type="color"
                  value={
                    form.color ||
                    activeWorkspace.categories.find((c) => c.id === form.category)?.color ||
                    '#2563eb'
                  }
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className="h-9 w-12 rounded border border-[var(--cadence-border)] bg-transparent cursor-pointer"
                />
                {form.color && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, color: undefined })}
                    className="text-xs text-[var(--cadence-text-muted)] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ev-location" className="block text-xs font-medium mb-1">
                Location
              </label>
              <input
                id="ev-location"
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Room, building, or desk"
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="ev-link" className="block text-xs font-medium mb-1">
                Resource Link
              </label>
              <input
                id="ev-link"
                type="url"
                value={form.link}
                onChange={(e) => setForm({ ...form, link: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-desc" className="block text-xs font-medium mb-1">
              Description &amp; Study Notes
            </label>
            <textarea
              id="ev-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Topics covered, chapter goals, or preparation notes..."
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
            />
          </div>

          {/* Subtasks */}
          <div>
            <div className="text-xs font-medium mb-1.5">Subtasks</div>
            <div className="space-y-1.5 mb-2">
              {form.subtasks.map((st) => (
                <div key={st.id} className="flex items-center justify-between gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={st.completed}
                      onChange={() =>
                        setForm({
                          ...form,
                          subtasks: form.subtasks.map((x) =>
                            x.id === st.id ? { ...x, completed: !x.completed } : x
                          ),
                        })
                      }
                    />
                    <span className={st.completed ? 'line-through opacity-60' : ''}>{st.title}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        subtasks: form.subtasks.filter((x) => x.id !== st.id),
                      })
                    }
                    className="text-[var(--cadence-text-muted)] hover:text-red-500"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add subtask..."
                className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newSubtask.trim()) return;
                  setForm({
                    ...form,
                    subtasks: [
                      ...form.subtasks,
                      { id: `st-${Date.now()}`, title: newSubtask.trim(), completed: false },
                    ],
                  });
                  setNewSubtask('');
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
              >
                <Plus className="w-3.5 h-3.5 inline" /> Add
              </button>
            </div>
          </div>

          {/* Attachments */}
          <div>
            <div className="text-xs font-medium mb-1.5">Attachments &amp; References</div>
            {form.attachments.length > 0 && (
              <ul className="space-y-1 mb-2">
                {form.attachments.map((att) => (
                  <li key={att.id} className="flex items-center justify-between text-xs px-2 py-1 rounded bg-[var(--cadence-surface-muted)]">
                    <span className="truncate">{att.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          attachments: form.attachments.filter((a) => a.id !== att.id),
                        })
                      }
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                value={newAttachment}
                onChange={(e) => setNewAttachment(e.target.value)}
                placeholder="Reference file name or syllabus URL..."
                className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newAttachment.trim()) return;
                  setForm({
                    ...form,
                    attachments: [
                      ...form.attachments,
                      {
                        id: `att-${Date.now()}`,
                        name: newAttachment.trim(),
                        urlOrNote: newAttachment.trim(),
                      },
                    ],
                  });
                  setNewAttachment('');
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
              >
                Attach
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[var(--cadence-border)]">
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={form.completed}
                onChange={(e) => setForm({ ...form, completed: e.target.checked })}
              />
              Mark session completed
            </label>

            <div className="flex items-center gap-2">
              {isExisting && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      duplicateEvent(form);
                      closeEventModal();
                    }}
                    className="flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
                  >
                    <Copy className="w-3.5 h-3.5" /> Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteEvent(form.id);
                      closeEventModal();
                    }}
                    className="flex items-center gap-1 px-3 py-2 rounded-lg border border-red-500/30 text-red-600 dark:text-red-400 text-xs hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </>
              )}
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium hover:opacity-90"
              >
                {isExisting ? 'Save Changes' : 'Create Event'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
