import React, { Suspense, lazy, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, FirestoreErrorBoundary } from './context/AuthContext';
import { OmniaProvider, useOmnia } from './context/OmniaContext';
import { OmniaUniverseProvider } from './context/OmniaUniverseContext';
import { NavSection } from './types';
import { ParallaxBackground } from './components/ParallaxBackground';
import { ScrollProgressBar, ViewTransition, OmniaLoader } from './components/MotionPrimitives';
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
import { EnvironmentCanvas } from './components/omnia/EnvironmentCanvas';
import {
  OmniaAppLauncherModal,
  OmniaContextMenu,
  OmniaControlCentreModal,
  OmniaDiscoveryBar,
  OmniaFullscreenAmbience,
  OmniaOfflineBanner,
  OmniaPiPWindow,
  OmniaQuickDock,
  OmniaSplitSecondaryPane,
  OmniaTabStrip,
} from './components/omnia/OmniaShellEnhancements';

const PersonalisationStudioView = lazy(() =>
  import('./components/omnia/PersonalisationStudioView').then((m) => ({ default: m.PersonalisationStudioView }))
);
const UtilitiesHubView = lazy(() =>
  import('./components/omnia/UtilitiesHubView').then((m) => ({ default: m.UtilitiesHubView }))
);
const KnowledgeHubView = lazy(() =>
  import('./components/omnia/KnowledgeHubView').then((m) => ({ default: m.KnowledgeHubView }))
);
const LearningLabsView = lazy(() =>
  import('./components/omnia/LearningLabsView').then((m) => ({ default: m.LearningLabsView }))
);
const AutomationView = lazy(() =>
  import('./components/omnia/AutomationFilesView').then((m) => ({ default: m.AutomationView }))
);
const FileMediaCentreView = lazy(() =>
  import('./components/omnia/AutomationFilesView').then((m) => ({ default: m.FileMediaCentreView }))
);
const ProfileRewardsView = lazy(() =>
  import('./components/omnia/EcosystemHubView').then((m) => ({ default: m.ProfileRewardsView }))
);
const IntegrationsHubView = lazy(() =>
  import('./components/omnia/EcosystemHubView').then((m) => ({ default: m.IntegrationsHubView }))
);
const ExperimentalLabView = lazy(() =>
  import('./components/omnia/EcosystemHubView').then((m) => ({ default: m.ExperimentalLabView }))
);
const DeveloperDiagnosticsView = lazy(() =>
  import('./components/omnia/EcosystemHubView').then((m) => ({ default: m.DeveloperDiagnosticsView }))
);

// 20 Independent Personal Life & Digital Universe Views
const DigitalDiaryView = lazy(() =>
  import('./components/omnia/universe/DiaryAndVaultViews').then((m) => ({ default: m.DigitalDiaryView }))
);
const PrivateVaultView = lazy(() =>
  import('./components/omnia/universe/DiaryAndVaultViews').then((m) => ({ default: m.PrivateVaultView }))
);
const MemoryLibraryView = lazy(() =>
  import('./components/omnia/universe/MemoryAndScrapbookViews').then((m) => ({ default: m.MemoryLibraryView }))
);
const ScrapbookStudioView = lazy(() =>
  import('./components/omnia/universe/MemoryAndScrapbookViews').then((m) => ({ default: m.ScrapbookStudioView }))
);
const LifeOrganiserView = lazy(() =>
  import('./components/omnia/universe/OrganiserAndWishlistViews').then((m) => ({ default: m.LifeOrganiserView }))
);
const WishlistCollectionsView = lazy(() =>
  import('./components/omnia/universe/OrganiserAndWishlistViews').then((m) => ({ default: m.WishlistCollectionsView }))
);
const TravelJournalView = lazy(() =>
  import('./components/omnia/universe/TravelAndCelebrationsViews').then((m) => ({ default: m.TravelJournalView }))
);
const CelebrationStudioView = lazy(() =>
  import('./components/omnia/universe/TravelAndCelebrationsViews').then((m) => ({ default: m.CelebrationStudioView }))
);
const MediaLibraryView = lazy(() =>
  import('./components/omnia/universe/MediaAndReadingViews').then((m) => ({ default: m.MediaLibraryView }))
);
const ReadingRoomView = lazy(() =>
  import('./components/omnia/universe/MediaAndReadingViews').then((m) => ({ default: m.ReadingRoomView }))
);
const MilestonesView = lazy(() =>
  import('./components/omnia/universe/MilestonesTimelineReflectionViews').then((m) => ({ default: m.MilestonesView }))
);
const LifeTimelineView = lazy(() =>
  import('./components/omnia/universe/MilestonesTimelineReflectionViews').then((m) => ({ default: m.LifeTimelineView }))
);
const ReflectionView = lazy(() =>
  import('./components/omnia/universe/MilestonesTimelineReflectionViews').then((m) => ({ default: m.ReflectionView }))
);
const CreativeStudioView = lazy(() =>
  import('./components/omnia/universe/CreativeDiscoveryHabitsViews').then((m) => ({ default: m.CreativeStudioView }))
);
const CuriosityView = lazy(() =>
  import('./components/omnia/universe/CreativeDiscoveryHabitsViews').then((m) => ({ default: m.CuriosityView }))
);
const RoutinesView = lazy(() =>
  import('./components/omnia/universe/CreativeDiscoveryHabitsViews').then((m) => ({ default: m.RoutinesView }))
);
const VirtualRoomView = lazy(() =>
  import('./components/omnia/universe/VirtualRoomView').then((m) => ({ default: m.VirtualRoomView }))
);
const PetCompanionView = lazy(() =>
  import('./components/omnia/universe/PetMiniAppsArchiveViews').then((m) => ({ default: m.PetCompanionView }))
);
const MiniAppsView = lazy(() =>
  import('./components/omnia/universe/PetMiniAppsArchiveViews').then((m) => ({ default: m.MiniAppsView }))
);
const DigitalArchiveView = lazy(() =>
  import('./components/omnia/universe/PetMiniAppsArchiveViews').then((m) => ({ default: m.DigitalArchiveView }))
);

const LazyFallback: React.FC = () => (
  <div className="glass-panel p-8 flex items-center justify-center">
    <OmniaLoader variant="morph-logo" label="Loading OMNIA module..." />
  </div>
);

const AppShell: React.FC = () => {
  const { activeNav, settings } = useApp();
  const { omnia, setContextMenu } = useOmnia();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const densityPadding =
    settings.density === 'compact'
      ? 'p-3 lg:p-4'
      : settings.density === 'spacious'
        ? 'p-5 lg:p-8'
        : 'p-4 lg:p-6';

  const renderSectionByNav = (nav: NavSection) => {
    switch (nav) {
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
      case 'studio':
        return <PersonalisationStudioView />;
      case 'utilities':
        return <UtilitiesHubView />;
      case 'knowledge':
        return <KnowledgeHubView />;
      case 'labs':
        return <LearningLabsView />;
      case 'automation':
        return <AutomationView />;
      case 'files':
        return <FileMediaCentreView />;
      case 'profile':
        return <ProfileRewardsView />;
      case 'integrations':
        return <IntegrationsHubView />;
      case 'lab':
        return <ExperimentalLabView />;
      case 'developer':
        return <DeveloperDiagnosticsView />;
      case 'diary':
        return <DigitalDiaryView />;
      case 'memories':
        return <MemoryLibraryView />;
      case 'scrapbook':
        return <ScrapbookStudioView />;
      case 'life-organiser':
        return <LifeOrganiserView />;
      case 'wishlist':
        return <WishlistCollectionsView />;
      case 'travel':
        return <TravelJournalView />;
      case 'media-library':
        return <MediaLibraryView />;
      case 'reading-room':
        return <ReadingRoomView />;
      case 'milestones':
        return <MilestonesView />;
      case 'life-timeline':
        return <LifeTimelineView />;
      case 'pet-corner':
        return <PetCompanionView />;
      case 'creative-studio':
        return <CreativeStudioView />;
      case 'vault':
        return <PrivateVaultView />;
      case 'curiosity':
        return <CuriosityView />;
      case 'celebrations':
        return <CelebrationStudioView />;
      case 'routines':
        return <RoutinesView />;
      case 'virtual-room':
        return <VirtualRoomView />;
      case 'reflection':
        return <ReflectionView />;
      case 'mini-apps':
        return <MiniAppsView />;
      case 'archive':
        return <DigitalArchiveView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <HomeDashboard />;
    }
  };

  return (
    <div
      className="min-h-screen relative text-[var(--cadence-text)] transition-colors duration-200"
      onContextMenu={(e) => {
        if (!omnia.experimentFlags.contextMenus) return;
        const target = e.target as HTMLElement;
        if (target.closest('input, textarea, select')) return;
        e.preventDefault();
        setContextMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      <ScrollProgressBar />
      <ParallaxBackground />
      <EnvironmentCanvas />

      <div className="relative z-10 min-h-screen flex">
        <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

        <div className="flex-1 min-w-0 flex flex-col min-h-screen">
          <OmniaOfflineBanner />
          <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
          <OmniaTabStrip />

          <main
            className={`flex-1 ${densityPadding} ${
              omnia.splitView.enabled ? 'max-w-[1680px]' : 'max-w-[1440px]'
            } w-full mx-auto pb-36`}
          >
            <OmniaDiscoveryBar />
            <Suspense fallback={<LazyFallback />}>
              {omnia.splitView.enabled ? (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
                  <ViewTransition routeKey={activeNav}>{renderSectionByNav(activeNav)}</ViewTransition>
                  <OmniaSplitSecondaryPane renderSection={renderSectionByNav} />
                </div>
              ) : (
                <ViewTransition routeKey={activeNav}>{renderSectionByNav(activeNav)}</ViewTransition>
              )}
            </Suspense>
          </main>

          <MiniPlayer />
        </div>
      </div>

      <OmniaQuickDock />
      <OmniaPiPWindow />
      <OmniaAppLauncherModal />
      <OmniaControlCentreModal />
      <OmniaContextMenu />
      <OmniaFullscreenAmbience />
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
          <OmniaProvider>
            <OmniaUniverseProvider>
              <AppShell />
            </OmniaUniverseProvider>
          </OmniaProvider>
        </AppProvider>
      </AuthProvider>
    </FirestoreErrorBoundary>
  );
}
