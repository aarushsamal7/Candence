import React, { useMemo, useState } from 'react';
import { Bookmark, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useOmnia } from '../context/OmniaContext';
import { useUniverse } from '../context/OmniaUniverseContext';
import { NAV_ITEMS } from './Sidebar';
import { THEME_PRESETS } from '../data/seedData';
import { NavSection } from '../types';
import { runUniversalSearch } from '../utils/omniaAutomation';

export const CommandPalette: React.FC = () => {
  const {
    commandOpen,
    setCommandOpen,
    setActiveNav,
    activeWorkspace,
    openNewEventModal,
    updateSettings,
  } = useApp();
  const { omnia, recordSearchQuery, toggleSavedSearch, setLauncherOpen } = useOmnia();
  const { universe } = useUniverse();

  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navMatches = NAV_ITEMS.filter((n) => !q || n.label.toLowerCase().includes(q)).slice(0, 8);
    const workspaceHits = runUniversalSearch(activeWorkspace, query, {
      bookmarks: omnia.bookmarks,
      glossary: omnia.glossary,
      snippets: omnia.snippets,
      files: omnia.files,
    });
    const universeHits: Array<{ id: string; kind: string; title: string; subtitle: string; targetNav: NavSection }> = [];
    if (q) {
      universe.diaryEntries.forEach((d) => {
        if (d.title.toLowerCase().includes(q) || d.body.toLowerCase().includes(q)) {
          universeHits.push({ id: d.id, kind: 'diary', title: d.title, subtitle: d.date, targetNav: 'diary' });
        }
      });
      universe.memoryItems
        .filter((m) => !m.deletedAt)
        .forEach((m) => {
          if (m.title.toLowerCase().includes(q) || m.caption.toLowerCase().includes(q)) {
            universeHits.push({ id: m.id, kind: 'memory', title: m.title, subtitle: m.date, targetNav: 'memories' });
          }
        });
      universe.trips.forEach((t) => {
        if (t.title.toLowerCase().includes(q) || t.country.toLowerCase().includes(q) || t.city.toLowerCase().includes(q)) {
          universeHits.push({ id: t.id, kind: 'travel', title: t.title, subtitle: `${t.city}, ${t.country}`, targetNav: 'travel' });
        }
      });
      universe.books.forEach((b) => {
        if (b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)) {
          universeHits.push({ id: b.id, kind: 'book', title: b.title, subtitle: b.author, targetNav: 'reading-room' });
        }
      });
      universe.miniApps.forEach((ma) => {
        if (ma.name.toLowerCase().includes(q)) {
          universeHits.push({ id: ma.id, kind: 'mini-app', title: ma.name, subtitle: ma.kind, targetNav: 'mini-apps' });
        }
      });
    }
    const universalHits = [...workspaceHits, ...universeHits].slice(0, 14);
    const themeMatches = q
      ? THEME_PRESETS.filter((t) => t.name.toLowerCase().includes(q)).slice(0, 4)
      : [];

    return { navMatches, universalHits, themeMatches };
  }, [query, activeWorkspace, omnia.bookmarks, omnia.glossary, omnia.snippets, omnia.files, universe]);

  if (!commandOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={() => setCommandOpen(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-label="Global Search and Command Palette"
        className="relative z-10 w-full max-w-2xl glass-panel bg-[var(--cadence-surface-solid)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--cadence-border)]">
          <Search className="w-4 h-4 text-[var(--cadence-text-muted)]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search or filter with type:note, type:mistake, type:file, type:bookmark..."
            className="w-full bg-transparent text-sm focus:outline-none"
          />
          {query.trim() && (
            <button
              type="button"
              onClick={() => toggleSavedSearch(query)}
              title="Pin search query"
              aria-label="Save search query"
              className="p-1 rounded hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-accent)]"
            >
              <Bookmark className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            aria-label="Close command menu"
            className="p-1 rounded hover:bg-[var(--cadence-surface-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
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
                setLauncherOpen(true);
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
            >
              Open App Launcher
            </button>
            {omnia.savedSearches.map((saved) => (
              <button
                key={saved}
                type="button"
                onClick={() => setQuery(saved)}
                className="px-2.5 py-1 text-[11px] font-mono-tabular rounded-lg bg-[var(--cadence-surface-muted)] hover:border-[var(--cadence-accent)] border border-[var(--cadence-border)]"
              >
                {saved}
              </button>
            ))}
          </div>

          {!query.trim() && omnia.searchHistory.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-[var(--cadence-text-muted)] px-2 pb-1">
                Recent Searches
              </div>
              <div className="flex flex-wrap gap-1.5 px-2">
                {omnia.searchHistory.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setQuery(h)}
                    className="px-2 py-1 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.navMatches.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-[var(--cadence-text-muted)] px-2 pb-1">
                Navigation &amp; Hubs
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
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

          {results.universalHits.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-[var(--cadence-text-muted)] px-2 pb-1">
                Workspace Discovery ({results.universalHits.length})
              </div>
              <div className="space-y-1">
                {results.universalHits.map((hit) => (
                  <button
                    key={`${hit.kind}-${hit.id}`}
                    type="button"
                    onClick={() => {
                      recordSearchQuery(query);
                      setActiveNav(hit.targetNav);
                      setCommandOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs hover:bg-[var(--cadence-surface-muted)]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-semibold uppercase text-[var(--cadence-accent)] w-16 shrink-0 text-left">
                        {hit.kind}
                      </span>
                      <span className="font-medium truncate">{hit.title}</span>
                    </div>
                    <span className="text-[11px] text-[var(--cadence-text-muted)] ml-2 truncate max-w-44">
                      {hit.subtitle}
                    </span>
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
                      updateSettings({ themeId: th.id, colorModeChoice: 'theme' });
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
