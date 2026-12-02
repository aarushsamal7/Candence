import React from 'react';
import {
  Activity,
  AlarmClock,
  AlertTriangle,
  Archive,
  Atom,
  Award,
  BarChart3,
  BookHeart,
  BookMarked,
  BookOpen,
  Box,
  Calendar,
  CalendarHeart,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Disc3,
  Film,
  FileText,
  Flag,
  FlaskConical,
  FolderOpen,
  GitBranch,
  GraduationCap,
  Grid,
  Heart,
  Home,
  Images,
  KeyRound,
  LayoutGrid,
  Library,
  Link2,
  ListMusic,
  LogIn,
  Music,
  Palette,
  Paintbrush,
  PawPrint,
  Plane,
  Repeat,
  Scissors,
  Settings,
  Shield,
  Sparkles,
  Target,
  Terminal,
  Timer,
  User,
  Users,
  Volume2,
  Workflow,
  Wrench,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { NavSection } from '../types';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useOmnia } from '../context/OmniaContext';
import { useUniverse } from '../context/OmniaUniverseContext';
import { OmniaHubFlags } from '../types/omnia';
import { UniverseHubFlags } from '../types/omniaUniverse';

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
  { id: 'studio', label: 'Studio', group: 'OMNIA Suite', icon: Palette },
  { id: 'utilities', label: 'Utilities', group: 'OMNIA Suite', icon: Wrench },
  { id: 'knowledge', label: 'Knowledge Map', group: 'OMNIA Suite', icon: GitBranch },
  { id: 'labs', label: 'Learning Labs', group: 'OMNIA Suite', icon: Atom },
  { id: 'automation', label: 'Automation', group: 'OMNIA Suite', icon: Workflow },
  { id: 'files', label: 'File Centre', group: 'OMNIA Suite', icon: FolderOpen },
  { id: 'profile', label: 'Profile & XP', group: 'OMNIA Suite', icon: User },
  { id: 'integrations', label: 'Integrations', group: 'OMNIA Suite', icon: Link2 },
  { id: 'lab', label: 'Feature Lab', group: 'OMNIA Suite', icon: FlaskConical },
  { id: 'developer', label: 'Developer', group: 'OMNIA Suite', icon: Terminal },
  { id: 'diary', label: 'Digital Diary', group: 'Journal & Memories', icon: BookHeart },
  { id: 'memories', label: 'Memory Library', group: 'Journal & Memories', icon: Images },
  { id: 'scrapbook', label: 'Scrapbook Studio', group: 'Journal & Memories', icon: Scissors },
  { id: 'reflection', label: 'Reflection & Letters', group: 'Journal & Memories', icon: Sparkles },
  { id: 'life-timeline', label: 'Life Timeline', group: 'Journal & Memories', icon: Award },
  { id: 'life-organiser', label: 'Life Organiser', group: 'Life & Organiser', icon: CalendarHeart },
  { id: 'wishlist', label: 'Wishlist & Collections', group: 'Life & Organiser', icon: Heart },
  { id: 'travel', label: 'Travel Journal', group: 'Life & Organiser', icon: Plane },
  { id: 'celebrations', label: 'Celebration Studio', group: 'Life & Organiser', icon: Sparkles },
  { id: 'milestones', label: 'Life Milestones', group: 'Life & Organiser', icon: Flag },
  { id: 'routines', label: 'Habits & Routines', group: 'Life & Organiser', icon: Repeat },
  { id: 'media-library', label: 'Media Library', group: 'Creative & Media', icon: Film },
  { id: 'reading-room', label: 'Reading Room', group: 'Creative & Media', icon: Library },
  { id: 'creative-studio', label: 'Creative Studio', group: 'Creative & Media', icon: Paintbrush },
  { id: 'curiosity', label: 'Daily Curiosity', group: 'Creative & Media', icon: Compass },
  { id: 'virtual-room', label: 'Virtual 3D Room', group: 'Vault & Universe', icon: Box },
  { id: 'pet-corner', label: 'Pet & Garden', group: 'Vault & Universe', icon: PawPrint },
  { id: 'mini-apps', label: 'Personal Mini-Apps', group: 'Vault & Universe', icon: Wrench },
  { id: 'vault', label: 'Private Vault', group: 'Vault & Universe', icon: KeyRound },
  { id: 'archive', label: 'Digital Archive', group: 'Vault & Universe', icon: Archive },
  { id: 'settings', label: 'Settings', group: 'System', icon: Settings },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activeNav, setActiveNav, workspaces, activeWorkspace, switchWorkspace, createWorkspace } = useApp();
  const { user } = useAuth();
  const { omnia, toggleSidebarCollapsed, setLauncherOpen } = useOmnia();
  const { universe } = useUniverse();

  const collapsed = omnia.sidebarCollapsed;
  const groups = [
    'Workspace',
    'Knowledge',
    'Timekeeping',
    'Audio',
    'Progress',
    'Community',
    'OMNIA Suite',
    'Journal & Memories',
    'Life & Organiser',
    'Creative & Media',
    'Vault & Universe',
    'Library',
    'System',
  ];

  const handleSelect = (id: NavSection) => {
    setActiveNav(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-3.5 py-4 border-b border-[var(--cadence-border)]">
        {!collapsed && (
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 text-left"
          >
            Cadence
          </button>
        )}
        <div className="flex items-center gap-1 ml-auto">
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)]"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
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
      </div>

      {!collapsed && (
        <div className="px-3 py-3 border-b border-[var(--cadence-border)] space-y-2">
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
          <button
            type="button"
            onClick={() => setLauncherOpen(true)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs hover:border-[var(--cadence-accent)]/50"
          >
            <span className="flex items-center gap-1.5 font-medium">
              <Grid className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
              <span>App Launcher</span>
            </span>
            <kbd className="font-mono-tabular text-[10px] opacity-65">⇧⌘L</kbd>
          </button>
        </div>
      )}

      <nav aria-label="Main Navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {groups.map((grp) => {
          const items = NAV_ITEMS.filter((i) => {
            if (i.group !== grp) return false;
            if (grp === 'OMNIA Suite' && i.id in omnia.enabledHubs) {
              return omnia.enabledHubs[i.id as keyof OmniaHubFlags];
            }
            if (i.id in universe.universeHubs) {
              return universe.universeHubs[i.id as keyof UniverseHubFlags];
            }
            return true;
          });
          if (items.length === 0) return null;
          return (
            <div key={grp}>
              {!collapsed && (
                <div className="px-2.5 pb-1 text-[11px] font-medium text-[var(--cadence-text-muted)]">
                  {grp}
                </div>
              )}
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`relative group w-full flex items-center ${collapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'} py-1.5 rounded-lg text-sm whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'text-[var(--cadence-accent-fg)] font-medium'
                            : 'text-[var(--cadence-text)] hover:bg-[var(--cadence-surface-muted)]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="sidebar-active-pill"
                            aria-hidden="true"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-[var(--cadence-accent)] shadow-sm -z-0"
                          />
                        )}
                        <Icon className="relative z-10 w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                        {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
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
          title={user ? user.displayName || 'Account' : 'Sign In'}
          className={`w-full flex items-center ${collapsed ? 'justify-center' : 'gap-2.5'} px-2.5 py-2 rounded-lg text-xs border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] transition-colors text-left`}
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
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="font-medium truncate">
                {user ? user.displayName || 'Signed In' : 'Sign In'}
              </div>
              <div className="text-[11px] text-[var(--cadence-text-muted)] truncate">
                {user ? 'Study Groups Synced' : 'Join Study Groups'}
              </div>
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block ${collapsed ? 'w-16' : 'w-60'} shrink-0 h-screen sticky top-0 glass-panel rounded-none border-y-0 border-l-0 transition-all`}
      >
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
