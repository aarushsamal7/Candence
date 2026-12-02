import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NAV_ITEMS } from './Sidebar';
import { THEME_PRESETS } from '../data/seedData';

export const CommandPalette: React.FC = () => {
  const {
    commandOpen,
    setCommandOpen,
    setActiveNav,
    activeWorkspace,
    openEditEventModal,
    openNewEventModal,
    updateSettings,
  } = useApp();

  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navMatches = NAV_ITEMS.filter((n) => !q || n.label.toLowerCase().includes(q)).slice(0, 6);
    const eventMatches = activeWorkspace.events
      .filter((e) => !q || e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))
      .slice(0, 5);
    const taskMatches = activeWorkspace.tasks
      .filter((t) => !q || t.title.toLowerCase().includes(q))
      .slice(0, 5);
    const noteMatches = activeWorkspace.notes
      .filter((n) => !q || n.title.toLowerCase().includes(q))
      .slice(0, 4);
    const themeMatches = q
      ? THEME_PRESETS.filter((t) => t.name.toLowerCase().includes(q)).slice(0, 4)
      : [];

    return { navMatches, eventMatches, taskMatches, noteMatches, themeMatches };
  }, [query, activeWorkspace]);

  if (!commandOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={() => setCommandOpen(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-label="Global Search and Command Palette"
        className="relative z-10 w-full max-w-xl glass-panel bg-[var(--cadence-surface-solid)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--cadence-border)]">
          <Search className="w-4 h-4 text-[var(--cadence-text-muted)]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events, tasks, notes, themes, or jump to view..."
            className="w-full bg-transparent text-sm focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            aria-label="Close command menu"
            className="p-1 rounded hover:bg-[var(--cadence-surface-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCommandOpen(false);
                openNewEventModal();
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]"
            >
              + Create Study Event
            </button>
            <button
              type="button"
              onClick={() => {
                setCommandOpen(false);
                setActiveNav('study-planner');
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
            >
              Generate Study Plan
            </button>
          </div>

          {results.navMatches.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-[var(--cadence-text-muted)] px-2 pb-1">
                Navigation
              </div>
              <div className="grid grid-cols-2 gap-1">
                {results.navMatches.map((nav) => (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(nav.id);
                      setCommandOpen(false);
                    }}
                    className="text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-[var(--cadence-surface-muted)]"
                  >
                    {nav.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.eventMatches.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-[var(--cadence-text-muted)] px-2 pb-1">
                Calendar Events
              </div>
              <div className="space-y-1">
                {results.eventMatches.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setCommandOpen(false);
                      openEditEventModal(ev);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs hover:bg-[var(--cadence-surface-muted)]"
                  >
                    <span className="font-medium truncate">{ev.title}</span>
                    <span className="font-mono-tabular text-[var(--cadence-text-muted)] ml-2 shrink-0">
                      {ev.date} · {ev.startTime}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.taskMatches.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-[var(--cadence-text-muted)] px-2 pb-1">
                Tasks
              </div>
              <div className="space-y-1">
                {results.taskMatches.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveNav('tasks');
                      setCommandOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs hover:bg-[var(--cadence-surface-muted)]"
                  >
                    <span className="truncate">{t.title}</span>
                    <span className="text-[var(--cadence-text-muted)] ml-2 shrink-0">{t.dueDate}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.noteMatches.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-[var(--cadence-text-muted)] px-2 pb-1">
                Notes
              </div>
              <div className="space-y-1">
                {results.noteMatches.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setActiveNav('notes');
                      setCommandOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-[var(--cadence-surface-muted)]"
                  >
                    {n.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.themeMatches.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-[var(--cadence-text-muted)] px-2 pb-1">
                Switch Theme
              </div>
              <div className="flex flex-wrap gap-1.5 px-2">
                {results.themeMatches.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => {
                      updateSettings({ themeId: th.id });
                      setCommandOpen(false);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
                  >
                    {th.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
