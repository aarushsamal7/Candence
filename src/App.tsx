import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, FirestoreErrorBoundary } from './context/AuthContext';
import { ParallaxBackground } from './components/ParallaxBackground';
import { ScrollProgressBar, ViewTransition } from './components/MotionPrimitives';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { MiniPlayer } from './components/MiniPlayer';
import { CommandPalette } from './components/CommandPalette';
import { EventModal } from './components/EventModal';
import { HomeDashboard } from './components/HomeDashboard';
import { CalendarView } from './components/CalendarView';
import { StudyPlannerView } from './components/StudyPlannerView';
import { TimetableView } from './components/TimetableView';
import { TasksView } from './components/TasksView';
import { NotesView } from './components/NotesView';
import { JournalView } from './components/JournalView';
import { ClockView, FocusTimerView, StopwatchView } from './components/TimekeepingViews';
import { MusicView, PlaylistsView, SoundsView } from './components/AudioViews';
import { AnalyticsView } from './components/AnalyticsView';
import { MistakeNotebookView } from './components/MistakeNotebookView';
import { SpotifyView } from './components/SpotifyView';
import { CommunityView } from './components/CommunityView';
import { BlockerView } from './components/BlockerView';
import {
  ExaminationsView,
  GoalsView,
  HabitsView,
} from './components/GoalsHabitsExaminationsViews';
import {
  BlogView,
  SettingsView,
  TemplatesView,
} from './components/BlogTemplatesSettingsViews';

const AppShell: React.FC = () => {
  const { activeNav, settings } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const densityPadding =
    settings.density === 'compact'
      ? 'p-3 lg:p-4'
      : settings.density === 'spacious'
        ? 'p-5 lg:p-8'
        : 'p-4 lg:p-6';

  const renderSection = () => {
    switch (activeNav) {
      case 'home':
        return <HomeDashboard />;
      case 'calendar':
        return <CalendarView />;
      case 'study-planner':
        return <StudyPlannerView />;
      case 'timetable':
        return <TimetableView />;
      case 'tasks':
        return <TasksView />;
      case 'notes':
        return <NotesView />;
      case 'journal':
        return <JournalView />;
      case 'mistakes':
        return <MistakeNotebookView />;
      case 'focus-timer':
        return <FocusTimerView />;
      case 'stopwatch':
        return <StopwatchView />;
      case 'clock':
        return <ClockView />;
      case 'blocker':
        return <BlockerView />;
      case 'sounds':
        return <SoundsView />;
      case 'music':
        return <MusicView />;
      case 'playlists':
        return <PlaylistsView />;
      case 'spotify':
        return <SpotifyView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'goals':
        return <GoalsView />;
      case 'habits':
        return <HabitsView />;
      case 'examinations':
        return <ExaminationsView />;
      case 'community':
        return <CommunityView />;
      case 'blog':
        return <BlogView />;
      case 'templates':
        return <TemplatesView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <HomeDashboard />;
    }
  };

  return (
    <div className="min-h-screen relative text-[var(--cadence-text)] transition-colors duration-200">
      <ScrollProgressBar />
      <ParallaxBackground />

      <div className="relative z-10 min-h-screen flex">
        <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

        <div className="flex-1 min-w-0 flex flex-col min-h-screen">
          <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

          <main className={`flex-1 ${densityPadding} max-w-[1440px] w-full mx-auto`}>
            <ViewTransition routeKey={activeNav}>{renderSection()}</ViewTransition>
          </main>

          <MiniPlayer />
        </div>
      </div>

      <CommandPalette />
      <EventModal />
    </div>
  );
};

export default function App() {
  return (
    <FirestoreErrorBoundary>
      <AuthProvider>
        <AppProvider>
          <AppShell />
        </AppProvider>
      </AuthProvider>
    </FirestoreErrorBoundary>
  );
}
