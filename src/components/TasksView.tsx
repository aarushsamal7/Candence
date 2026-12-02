import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryId, PriorityLevel, TaskCategory, TaskItem, TaskViewMode } from '../types';
import { toDateKey } from '../utils/calendarMath';

const TASK_CATEGORIES: TaskCategory[] = [
  'Homework',
  'Revision',
  'Practice',
  'Reading',
  'Assignments',
  'Projects',
  'Tests',
  'Research',
  'Personal',
  'Miscellaneous',
];

const TASK_VIEWS: Array<{ id: TaskViewMode; label: string }> = [
  { id: 'list', label: 'List' },
  { id: 'board', label: 'Board' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'priority', label: 'Priority' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'overdue', label: 'Overdue' },
];

export const TasksView: React.FC = () => {
  const { activeWorkspace, upsertTask, deleteTask } = useApp();
  const todayKey = toDateKey(new Date());

  const [viewMode, setViewMode] = useState<TaskViewMode>('list');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'all'>('all');
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Create form state
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState<CategoryId>('mathematics');
  const [newCategory, setNewCategory] = useState<TaskCategory>('Homework');
  const [newPriority, setNewPriority] = useState<PriorityLevel>('medium');
  const [newDueDate, setNewDueDate] = useState(todayKey);
  const [newEstimate, setNewEstimate] = useState(45);

  const filteredTasks = useMemo(() => {
    let list = [...activeWorkspace.tasks];
    if (categoryFilter !== 'all') list = list.filter((t) => t.category === categoryFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.chapter.toLowerCase().includes(q) ||
          t.tags.some((tg) => tg.toLowerCase().includes(q))
      );
    }

    if (viewMode === 'today') list = list.filter((t) => t.dueDate === todayKey && !t.completed);
    else if (viewMode === 'upcoming') list = list.filter((t) => t.dueDate > todayKey && !t.completed);
    else if (viewMode === 'completed') list = list.filter((t) => t.completed);
    else if (viewMode === 'overdue') list = list.filter((t) => t.dueDate < todayKey && !t.completed);

    return list.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [activeWorkspace.tasks, categoryFilter, search, viewMode, todayKey]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: TaskItem = {
      id: `tsk-${Date.now()}`,
      title: newTitle.trim(),
      description: '',
      subject: newSubject,
      chapter: '',
      category: newCategory,
      priority: newPriority,
      dueDate: newDueDate,
      dueTime: '20:00',
      estimatedMinutes: newEstimate,
      actualMinutes: 0,
      checklist: [],
      attachments: [],
      notes: '',
      tags: [],
      reminderMinutes: 15,
      recurrence: 'none',
      completed: false,
      createdAt: new Date().toISOString(),
    };
    upsertTask(item);
    setNewTitle('');
  };

  const toggleComplete = (t: TaskItem) => {
    upsertTask({
      ...t,
      completed: !t.completed,
      completedAt: !t.completed ? new Date().toISOString() : undefined,
      actualMinutes: !t.completed && t.actualMinutes === 0 ? t.estimatedMinutes : t.actualMinutes,
    });
  };

  const selectedTask = activeWorkspace.tasks.find((t) => t.id === selectedTaskId) ?? null;

  const renderTaskRow = (t: TaskItem) => {
    const catMeta = activeWorkspace.categories.find((c) => c.id === t.subject);
    return (
      <div
        key={t.id}
        draggable
        onDragStart={() => setDraggingTaskId(t.id)}
        className="p-3 rounded-xl border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/35 flex items-center justify-between gap-3 hover:bg-[var(--cadence-surface-muted)]/70 transition-colors"
      >
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => toggleComplete(t)}
            aria-label={`Toggle completion for ${t.title}`}
            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
              t.completed
                ? 'bg-[var(--cadence-accent)] border-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]'
                : 'border-[var(--cadence-border)]'
            }`}
          >
            {t.completed && <Check className="w-3 h-3" />}
          </button>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setSelectedTaskId(t.id)}
              className={`text-sm font-medium text-left hover:underline ${
                t.completed ? 'line-through opacity-60' : ''
              }`}
            >
              {t.title}
            </button>
            <div className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
              {catMeta?.label ?? t.subject} · {t.category} · {t.priority} priority ·{' '}
              <span className="font-mono-tabular">{t.estimatedMinutes}m</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`font-mono-tabular text-xs ${
              t.dueDate < todayKey && !t.completed
                ? 'text-red-500 font-semibold'
                : 'text-[var(--cadence-text-muted)]'
            }`}
          >
            {t.dueDate}
          </span>
          <button
            type="button"
            onClick={() => deleteTask(t.id)}
            aria-label={`Delete ${t.title}`}
            className="p-1.5 rounded hover:bg-red-500/10 text-[var(--cadence-text-muted)] hover:text-red-500"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Add Task Bar */}
      <form onSubmit={handleAddTask} className="glass-panel p-4 flex flex-wrap items-center gap-2.5">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add new assignment, revision, or study task..."
          aria-label="New task title"
          className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
        />
        <select
          aria-label="Task subject"
          value={newSubject}
          onChange={(e) => setNewSubject(e.target.value as CategoryId)}
          className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        >
          {activeWorkspace.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Task category"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value as TaskCategory)}
          className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        >
          {TASK_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Task priority"
          value={newPriority}
          onChange={(e) => setNewPriority(e.target.value as PriorityLevel)}
          className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <input
          type="date"
          aria-label="Task due date"
          value={newDueDate}
          onChange={(e) => setNewDueDate(e.target.value)}
          className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular"
        />
        <input
          type="number"
          min={5}
          max={480}
          value={newEstimate}
          onChange={(e) => setNewEstimate(Number(e.target.value))}
          aria-label="Estimated minutes"
          className="w-20 px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular"
        />
        <button
          type="submit"
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Add Task
        </button>
      </form>

      {/* View Switcher & Filters */}
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {TASK_VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setViewMode(v.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                viewMode === v.id
                  ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]'
                  : 'text-[var(--cadence-text-muted)] hover:bg-[var(--cadence-surface-muted)]'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--cadence-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
            />
          </div>
          <select
            aria-label="Filter tasks by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as TaskCategory | 'all')}
            className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
          >
            <option value="all">All Categories</option>
            {TASK_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Content by View Mode */}
      {viewMode === 'board' ? (
        <div className="flex gap-4 overflow-x-auto pb-2">
          {TASK_CATEGORIES.slice(0, 6).map((cat) => {
            const colTasks = filteredTasks.filter((t) => t.category === cat);
            return (
              <div
                key={cat}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (!draggingTaskId) return;
                  const orig = activeWorkspace.tasks.find((t) => t.id === draggingTaskId);
                  if (orig) upsertTask({ ...orig, category: cat });
                  setDraggingTaskId(null);
                }}
                className="w-72 shrink-0 glass-panel p-3 space-y-2.5 min-h-[320px]"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[var(--cadence-border)]">
                  <span className="text-xs font-semibold">{cat}</span>
                  <span className="font-mono-tabular text-xs text-[var(--cadence-text-muted)]">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2">{colTasks.map(renderTaskRow)}</div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'priority' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(['urgent', 'high', 'medium', 'low'] as PriorityLevel[]).map((prio) => {
            const items = filteredTasks.filter((t) => t.priority === prio);
            return (
              <div
                key={prio}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (!draggingTaskId) return;
                  const orig = activeWorkspace.tasks.find((t) => t.id === draggingTaskId);
                  if (orig) upsertTask({ ...orig, priority: prio });
                  setDraggingTaskId(null);
                }}
                className="glass-panel p-4 space-y-2.5"
              >
                <h3 className="font-display text-sm font-semibold capitalize">
                  {prio} Priority ({items.length})
                </h3>
                <div className="space-y-2">{items.map(renderTaskRow)}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className={`${selectedTask ? 'lg:col-span-2' : 'lg:col-span-3'} glass-panel p-4 space-y-2`}>
            {filteredTasks.length === 0 ? (
              <div className="py-12 text-center text-xs text-[var(--cadence-text-muted)]">
                No tasks match this view. Add a new task above to begin.
              </div>
            ) : (
              filteredTasks.map(renderTaskRow)
            )}
          </div>

          {selectedTask && (
            <div className="glass-panel p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--cadence-border)]">
                <h3 className="font-display text-sm font-semibold">Task Details</h3>
                <button
                  type="button"
                  onClick={() => setSelectedTaskId(null)}
                  className="text-xs text-[var(--cadence-text-muted)] hover:underline"
                >
                  Close
                </button>
              </div>
              <input
                type="text"
                value={selectedTask.title}
                onChange={(e) => upsertTask({ ...selectedTask, title: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm font-medium"
              />
              <div className="grid grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  value={selectedTask.chapter}
                  placeholder="Chapter / Topic"
                  onChange={(e) => upsertTask({ ...selectedTask, chapter: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
                <input
                  type="time"
                  value={selectedTask.dueTime}
                  onChange={(e) => upsertTask({ ...selectedTask, dueTime: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
                />
              </div>
              <textarea
                rows={4}
                value={selectedTask.notes}
                placeholder="Study notes & instructions..."
                onChange={(e) => upsertTask({ ...selectedTask, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
              />
              <div className="space-y-1.5">
                <div className="text-xs font-medium">Checklist</div>
                {selectedTask.checklist.map((item) => (
                  <label key={item.id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() =>
                        upsertTask({
                          ...selectedTask,
                          checklist: selectedTask.checklist.map((c) =>
                            c.id === item.id ? { ...c, completed: !c.completed } : c
                          ),
                        })
                      }
                    />
                    <span className={item.completed ? 'line-through opacity-60' : ''}>
                      {item.title}
                    </span>
                  </label>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    upsertTask({
                      ...selectedTask,
                      checklist: [
                        ...selectedTask.checklist,
                        { id: `ck-${Date.now()}`, title: 'New step', completed: false },
                      ],
                    })
                  }
                  className="text-xs text-[var(--cadence-accent)] hover:underline"
                >
                  + Add checklist item
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
