import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Grid, Menu, Moon, Palette, Plus, Search, Sliders, Sun, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useOmnia } from '../context/OmniaContext';
import { ColorModeChoice } from '../types';
import { NAV_ITEMS } from './Sidebar';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

const MODE_OPTIONS: Array<{ id: ColorModeChoice; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'white', label: 'White', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'theme', label: 'Theme', icon: Palette },
];

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu }) => {
  const {
    activeNav,
    setActiveNav,
    setCommandOpen,
    openNewEventModal,
    settings,
    updateSettings,
    activeWorkspace,
    mutateWorkspace,
  } = useApp();
  const { user } = useAuth();
  const { setLauncherOpen, setControlCentreOpen } = useOmnia();

  const [now, setNow] = useState(() => new Date());
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentLabel = NAV_ITEMS.find((n) => n.id === activeNav)?.label ?? 'Home';
  const unreadCount = activeWorkspace.notifications.filter((n) => !n.read).length;

  const formattedClock = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: settings.timeFormat === '12h',
  });

  const markAllRead = () => {
    mutateWorkspace((ws) => ({
      ...ws,
      notifications: ws.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  return (
    <header className="sticky top-0 z-30 glass-panel rounded-none border-x-0 border-t-0 px-4 lg:px-6 py-3 flex items-center justify-between gap-3">
      {/* Zone 1: Menu trigger (mobile) + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
        >
          <Menu className="w-4 h-4" />
        </button>
        <h1 className="font-display text-base lg:text-lg font-semibold tracking-tight truncate">
          {currentLabel}
        </h1>
      </div>

      {/* Zone 2: Mode Switcher, Search & Quiet Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        <div
          role="group"
          aria-label="Display mode choice"
          className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
        >
          {MODE_OPTIONS.map((m) => {
            const Icon = m.icon;
            const active = (settings.colorModeChoice ?? 'white') === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => updateSettings({ colorModeChoice: m.id })}
                aria-pressed={active}
                title={`${m.label} Mode`}
                className={`px-2 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--cadence-surface-solid)] text-[var(--cadence-text)] shadow-xs'
                    : 'text-[var(--cadence-text-muted)] hover:text-[var(--cadence-text)]'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span className="hidden md:inline">{m.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          aria-label="Global search and command menu"
          className="flex items-center gap-2 px-3 py-1.5 text-xs text-[var(--cadence-text-muted)] bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] rounded-lg hover:text-[var(--cadence-text)] transition-colors whitespace-nowrap shrink-0"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Search or jump...</span>
          <kbd className="hidden lg:inline font-mono-tabular text-[11px] opacity-75">⌘K</kbd>
        </button>

        <button
          type="button"
          onClick={() => setLauncherOpen(true)}
          aria-label="Open OMNIA App Launcher"
          title="App Launcher"
          className="p-2 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)] transition-colors"
        >
          <Grid className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setControlCentreOpen(true)}
          aria-label="Open Quick Control Centre"
          title="Control Centre"
          className="p-2 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)] transition-colors"
        >
          <Sliders className="w-4 h-4" />
        </button>

        <span className="hidden xl:inline font-mono-tabular text-xs text-[var(--cadence-text-muted)] whitespace-nowrap shrink-0">
          {formattedClock}
        </span>

        <button
          type="button"
          onClick={() => updateSettings({ doNotDisturb: !settings.doNotDisturb })}
          aria-label={settings.doNotDisturb ? 'Disable Do Not Disturb' : 'Enable Do Not Disturb'}
          title={settings.doNotDisturb ? 'Do Not Disturb is active' : 'Enable Do Not Disturb'}
          className={`p-2 rounded-lg border border-[var(--cadence-border)] transition-colors ${
            settings.doNotDisturb
              ? 'bg-[var(--cadence-accent-soft)] text-[var(--cadence-accent)]'
              : 'hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)]'
          }`}
        >
          <BellOff className="w-4 h-4" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative p-2 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)] transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-[10px] font-medium flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[90vw] glass-panel shadow-xl p-4 z-50">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--cadence-border)]">
                <span className="text-sm font-semibold">Reminders &amp; Alerts</span>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs text-[var(--cadence-accent)] hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="p-1 rounded hover:bg-[var(--cadence-surface-muted)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {activeWorkspace.notifications.length === 0 ? (
                <p className="text-xs text-[var(--cadence-text-muted)] py-4 text-center">
                  No active notifications.
                </p>
              ) : (
                <ul className="space-y-2 max-h-64 overflow-y-auto">
                  {activeWorkspace.notifications.map((n) => (
                    <li
                      key={n.id}
                      className={`p-2.5 rounded-lg border border-[var(--cadence-border)] text-xs ${
                        n.read ? 'opacity-65' : 'bg-[var(--cadence-surface-muted)]'
                      }`}
                    >
                      <div className="font-medium">{n.title}</div>
                      <div className="text-[var(--cadence-text-muted)] mt-0.5">{n.detail}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setActiveNav('community')}
          aria-label={user ? `Community account (${user.displayName || 'Signed in'})` : 'Sign in for Community & Study Groups'}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] text-xs font-medium whitespace-nowrap shrink-0"
        >
          <User className="w-3.5 h-3.5 text-[var(--cadence-accent)]" />
          <span>{user ? (user.displayName?.split(' ')[0] || 'Account') : 'Sign In'}</span>
        </button>
      </div>

      {/* Zone 3: Single Primary Action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={() => openNewEventModal()}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Event</span>
        </button>
      </div>
    </header>
  );
};
