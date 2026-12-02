import { NavSection } from './index';
import { CustomDbRow } from '../utils/omniaKnowledge';
import { AutomationLogItem, AutomationRule } from '../utils/omniaAutomation';

export type OmniaAmbientScene =
  | 'none'
  | 'rain'
  | 'snow'
  | 'fireflies'
  | 'ocean'
  | 'fireplace'
  | 'starfield'
  | 'liquid-glass-orb'
  | 'aurora-3d';

export type OmniaParticleMode = 'none' | 'drift' | 'constellation' | 'bubbles' | 'repulsion';
export type OmniaColorBlindFilter = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';
export type OmniaCursorStyle = 'default' | 'crosshair' | 'spotlight' | 'precision';

export interface OmniaTabItem {
  id: string;
  nav: NavSection;
  label: string;
  pinned?: boolean;
}

export interface OmniaPiPState {
  open: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  mode: 'timer' | 'scratchpad' | 'ambience' | 'stopwatch';
}

export interface OmniaSplitViewState {
  enabled: boolean;
  secondaryNav: NavSection;
}

export type OmniaGlassMaterial =
  | 'liquid'
  | 'frosted'
  | 'crystal'
  | 'smoked'
  | 'iridescent'
  | 'metallic'
  | 'diffused';
export type OmniaMotionProfile = 'liquid-spring' | 'snappy' | 'editorial' | 'elastic' | 'minimal';
export type OmniaPageTransitionKind =
  | 'fade-slide'
  | 'scale-blur'
  | 'wipe'
  | 'perspective-3d'
  | 'circular'
  | 'diagonal'
  | 'liquid-morph';
export type OmniaMeshGradient =
  | 'none'
  | 'aurora'
  | 'sunset'
  | 'ocean'
  | 'midnight'
  | 'iridescent'
  | 'pastel'
  | 'metallic';
export type OmniaCursorEngine = 'off' | 'ring' | 'glow-trail' | 'magnetic-dot' | 'contextual';
export type OmniaVisualizerStyle = 'bars' | 'wave' | 'circular';

export interface OmniaStudioConfig {
  wallpaperUrl: string;
  videoUrl: string;
  wallpaperOpacity: number;
  ambientScene: OmniaAmbientScene;
  particleMode: OmniaParticleMode;
  spotlightEnabled: boolean;
  card3DTilt: boolean;
  kineticTypography: boolean;
  soundReactive: boolean;
  seasonalTheme: 'auto' | 'none' | 'spring' | 'summer' | 'autumn' | 'winter';
  cursorStyle: OmniaCursorStyle;
  fontWeight: 400 | 500 | 600 | 700;
  letterSpacingEm: number;
  lineHeight: number;
  scalePct: number;
  borderThickness: number;
  shadowDepth: 'flat' | 'soft' | 'deep';
  transitionMs: number;
  scrollbarStyle: 'subtle' | 'bold' | 'hidden';
  dyslexiaFont: boolean;
  reducedTransparency: boolean;
  readingMode: boolean;
  colorBlindFilter: OmniaColorBlindFilter;
  performanceMode: 'balanced' | 'ultra' | 'battery';
  lowBandwidthMode: boolean;
  customCss: string;
  customCssEnabled: boolean;
  // Motion & Liquid Glass Engine Extensions
  glassMaterial: OmniaGlassMaterial;
  motionProfile: OmniaMotionProfile;
  motionIntensity: number; // 0..100
  parallaxStrength: number; // 0..100
  pageTransition: OmniaPageTransitionKind;
  meshGradient: OmniaMeshGradient;
  cursorEngine: OmniaCursorEngine;
  magneticButtons: boolean;
  magneticRadiusPx: number; // 24..160
  soundSensitivity: number; // 25..200
  smoothScroll: boolean;
  visualizerStyle: OmniaVisualizerStyle;
  backgroundPaused: boolean;
}

export interface OmniaBookmark {
  id: string;
  title: string;
  url: string;
  folder: string;
  tags: string[];
  credibility: 'verified' | 'academic' | 'community' | 'unverified';
  readingList: boolean;
  completed: boolean;
  trailOrder: number;
  notes: string;
  createdAt: string;
}

export interface OmniaKnowledgeNode {
  id: string;
  label: string;
  category: string;
  x: number;
  y: number;
  notes: string;
}

export interface OmniaKnowledgeEdge {
  id: string;
  from: string;
  to: string;
  label: string;
}

export interface OmniaWhiteboardItem {
  id: string;
  kind: 'sticky' | 'rect' | 'diamond' | 'ellipse' | 'text';
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  color: string;
}

export interface OmniaWhiteboardStroke {
  id: string;
  color: string;
  width: number;
  points: Array<{ x: number; y: number }>;
}

export interface OmniaWhiteboardConnector {
  id: string;
  fromId: string;
  toId: string;
  label?: string;
}

export interface OmniaDatabaseColumn {
  id: string;
  name: string;
  type: 'text' | 'number' | 'select' | 'checkbox';
  options?: string[];
}

export interface OmniaDatabaseTable {
  id: string;
  name: string;
  columns: OmniaDatabaseColumn[];
  rows: CustomDbRow[];
}

export interface OmniaSnippet {
  id: string;
  title: string;
  language: string;
  code: string;
  notes: string;
}

export interface OmniaGlossaryItem {
  id: string;
  term: string;
  subject: string;
  definition: string;
  example: string;
}

export interface OmniaFileMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  folder: string;
  tags: string[];
  rating: number;
  colorLabel: string;
  version: number;
  versionsHistory: Array<{ version: number; savedAt: string; sizeBytes: number }>;
  createdAt: string;
  source: 'upload' | 'note' | 'mistake';
  previewDataUrl?: string;
  textContent?: string;
  favorite?: boolean;
  notes?: string;
}

export interface OmniaProfile {
  displayName: string;
  handle: string;
  role: string;
  bio: string;
  avatarUrl: string;
  coverGradient: string;
  interests: string[];
  links: Array<{ label: string; url: string }>;
  privacyMode: 'public' | 'friends' | 'private';
  guestModeActive: boolean;
}

export interface OmniaReward {
  id: string;
  title: string;
  costXp: number;
  redeemedCount: number;
  category: string;
}

export interface OmniaChallenge {
  id: string;
  title: string;
  period: 'daily' | 'weekly' | 'monthly';
  target: number;
  current: number;
  xpReward: number;
  completed: boolean;
}

export interface OmniaCustomWidget {
  id: string;
  title: string;
  kind: 'countdown' | 'quote' | 'checklist' | 'metric';
  configJson: string;
  visible: boolean;
}

export interface OmniaWishlistItem {
  id: string;
  title: string;
  votes: number;
  voted: boolean;
  status: 'Planned' | 'In Review' | 'Shipped';
}

export interface OmniaActivityEntry {
  id: string;
  action: string;
  detail: string;
  module: string;
  timestamp: string;
}

export interface OmniaNotificationPrefs {
  soundStyle: 'chime' | 'bell' | 'warm-chord' | 'silent';
  focusModeFilter: 'all' | 'urgent-only' | 'study-only';
  digestEnabled: boolean;
}

export interface OmniaHubFlags {
  studio: boolean;
  utilities: boolean;
  knowledge: boolean;
  labs: boolean;
  automation: boolean;
  files: boolean;
  profile: boolean;
  integrations: boolean;
  lab: boolean;
  developer: boolean;
}

export interface OmniaState {
  sidebarCollapsed: boolean;
  tabs: OmniaTabItem[];
  activeTabId: string;
  splitView: OmniaSplitViewState;
  pip: OmniaPiPState;
  pinnedDock: NavSection[];
  recentNavs: NavSection[];
  favoriteTools: string[];
  studio: OmniaStudioConfig;
  scratchpadText: string;
  scratchpadMarkdown: string;
  snippets: OmniaSnippet[];
  glossary: OmniaGlossaryItem[];
  bookmarks: OmniaBookmark[];
  knowledgeNodes: OmniaKnowledgeNode[];
  knowledgeEdges: OmniaKnowledgeEdge[];
  whiteboardItems: OmniaWhiteboardItem[];
  whiteboardStrokes: OmniaWhiteboardStroke[];
  whiteboardConnectors: OmniaWhiteboardConnector[];
  databaseTables: OmniaDatabaseTable[];
  automations: AutomationRule[];
  automationLogs: AutomationLogItem[];
  files: OmniaFileMeta[];
  fileFolders: string[];
  fileFolderOverrides?: Record<string, string>;
  profile: OmniaProfile;
  extraXp: number;
  spentXp: number;
  rewards: OmniaReward[];
  challenges: OmniaChallenge[];
  gamificationPrivateMode: boolean;
  shortcuts: Record<string, string>;
  searchHistory: string[];
  savedSearches: string[];
  notificationPrefs: OmniaNotificationPrefs;
  customWidgets: OmniaCustomWidget[];
  wishlist: OmniaWishlistItem[];
  activityLog: OmniaActivityEntry[];
  enabledHubs: OmniaHubFlags;
  experimentFlags: {
    floatingControlCentre: boolean;
    contextMenus: boolean;
    tabBar: boolean;
    quickDock: boolean;
    fullscreenAmbience: boolean;
    constellationEasterEgg: boolean;
  };
  tourDismissed: boolean;
}
