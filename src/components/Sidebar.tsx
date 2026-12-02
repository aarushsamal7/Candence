import React from 'react';
import {
  Activity,
  AlarmClock,
  AlertTriangle,
  BarChart3,
  BookMarked,
  BookOpen,
  Calendar,
  CheckSquare,
  Clock,
  Compass,
  Disc3,
  FileText,
  GraduationCap,
  Home,
  LayoutGrid,
  ListMusic,
  LogIn,
  Music,
  Settings,
  Shield,
  Sparkles,
  Target,
  Timer,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { NavSection } from '../types';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export const NAV_ITEMS: Array<{ id: NavSection; label: string; group: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'home', label: 'Home', group: 'Workspace', icon: Home },
  { id: 'calendar', label: 'Calendar', group: 'Workspace', icon: Calendar },
  { id: 'study-planner', label: 'Study Planner', group: 'Workspace', icon: Compass },
  { id: 'timetable', label: 'Timetable', group: 'Workspace', icon: LayoutGrid },
  { id: 'tasks', label: 'Tasks', group: 'Workspace', icon: CheckSquare },
  { id: 'notes', label: 'Notes', group: 'Knowledge', icon: FileText },
  { id: 'journal', label: 'Study Journal', group: 'Knowledge', icon: BookOpen },
  { id: 'mistakes', label: 'Mistake Notebook', group: 'Knowledge', icon: AlertTriangle },
  { id: 'examinations', label: 'Examinations', group: 'Knowledge', icon: GraduationCap },
  { id: 'focus-timer', label: 'Focus Timer', group: 'Timekeeping', icon: Timer },
  { id: 'stopwatch', label: 'Stopwatch', group: 'Timekeeping', icon: AlarmClock },
  { id: 'clock', label: 'Clock', group: 'Timekeeping', icon: Clock },
  { id: 'blocker', label: 'Focus Blocker', group: 'Timekeeping', icon: Shield },
  { id: 'sounds', label: 'Sounds', group: 'Audio', icon: Volume2 },
  { id: 'music', label: 'Music', group: 'Audio', icon: Music },
  { id: 'playlists', label: 'Playlists', group: 'Audio', icon: ListMusic },
  { id: 'spotify', label: 'Spotify', group: 'Audio', icon: Disc3 },
  { id: 'analytics', label: 'Analytics', group: 'Progress', icon: BarChart3 },
  { id: 'goals', label: 'Goals', group: 'Progress', icon: Target },
  { id: 'habits', label: 'Habits', group: 'Progress', icon: Activity },
  { id: 'community', label: 'Community & Groups', group: 'Community', icon: Users },
  { id: 'blog', label: 'Blog', group: 'Library', icon: BookMarked },
  { id: 'templates', label: 'Templates', group: 'Library', icon: Sparkles },
  { id: 'settings', label: 'Settings', group: 'System', icon: Settings },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activeNav, setActiveNav, workspaces, activeWorkspace, switchWorkspace, createWorkspace } = useApp();
  const { user } = useAuth();

  const groups = ['Workspace', 'Knowledge', 'Timekeeping', 'Audio', 'Progress', 'Community', 'Library', 'System'];

  const handleSelect = (id: NavSection) => {
    setActiveNav(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-4 border-b border-[var(--cadence-border)]">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 text-left"
        >
          Cadence
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-3 py-3 border-b border-[var(--cadence-border)]">
        <label htmlFor="workspace-select" className="sr-only">
          Active Workspace
        </label>
        <div className="flex items-center gap-1.5">
          <select
            id="workspace-select"
            value={activeWorkspace.id}
            onChange={(e) => switchWorkspace(e.target.value)}
            className="w-full text-xs font-medium px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] focus:outline-none"
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const name = `Workspace ${workspaces.length + 1}`;
              createWorkspace(name);
            }}
            title="Create new workspace"
            aria-label="Create new workspace"
            className="px-2 py-1.5 text-xs font-medium rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] whitespace-nowrap shrink-0"
          >
            +
          </button>
        </div>
      </div>

      <nav aria-label="Main Navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {groups.map((grp) => {
          const items = NAV_ITEMS.filter((i) => i.group === grp);
          return (
            <div key={grp}>
              <div className="px-2.5 pb-1 text-[11px] font-medium text-[var(--cadence-text-muted)]">
                {grp}
              </div>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-sm whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium'
                            : 'text-[var(--cadence-text)] hover:bg-[var(--cadence-surface-muted)]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[var(--cadence-border)]">
        <button
          type="button"
          onClick={() => handleSelect('community')}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] transition-colors text-left"
        >
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Account'}
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-full object-cover shrink-0"
            />
          ) : (
            <LogIn className="w-4 h-4 shrink-0 text-[var(--cadence-accent)]" />
          )}
          <div className="min-w-0 flex-1">
            <div className="font-medium truncate">
              {user ? user.displayName || 'Signed In' : 'Sign In'}
            </div>
            <div className="text-[11px] text-[var(--cadence-text-muted)] truncate">
              {user ? 'Study Groups Synced' : 'Join Study Groups'}
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0 glass-panel rounded-none border-y-0 border-l-0">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full glass-panel rounded-none border-y-0 border-l-0">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
