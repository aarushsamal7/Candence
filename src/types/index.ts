import type { UniverseNavSection } from './omniaUniverse';

export type NavSection =
  | 'home'
  | 'calendar'
  | 'study-planner'
  | 'timetable'
  | 'tasks'
  | 'notes'
  | 'focus-timer'
  | 'stopwatch'
  | 'clock'
  | 'sounds'
  | 'music'
  | 'playlists'
  | 'journal'
  | 'analytics'
  | 'goals'
  | 'habits'
  | 'examinations'
  | 'blog'
  | 'templates'
  | 'mistakes'
  | 'spotify'
  | 'community'
  | 'blocker'
  | 'studio'
  | 'utilities'
  | 'knowledge'
  | 'labs'
  | 'automation'
  | 'files'
  | 'profile'
  | 'integrations'
  | 'lab'
  | 'developer'
  | 'settings'
  | UniverseNavSection;

export type CalendarViewMode =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'academic'
  | 'examination'
  | 'subject'
  | 'timetable'
  | 'agenda'
  | 'timeline'
  | 'gantt'
  | 'semester'
  | 'custom';

export type CategoryId =
  | 'mathematics'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'english'
  | 'social-science'
  | 'computer-science'
  | 'school-classes'
  | 'coaching-classes'
  | 'homework'
  | 'assignments'
  | 'revision'
  | 'mock-tests'
  | 'practice-sessions'
  | 'examinations'
  | 'breaks'
  | 'personal'
  | 'other';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
  icon: string;
  isAcademic: boolean;
}

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';
export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'weekdays' | 'monthly';

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface EventAttachment {
  id: string;
  name: string;
  urlOrNote: string;
}

export interface StudyEvent {
  id: string;
  title: string;
  description: string;
  category: CategoryId;
  calendarScope: 'academic' | 'personal';
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  color?: string;
  priority: PriorityLevel;
  recurrence: RecurrenceType;
  recurrenceEndDate?: string;
  reminderMinutes: number; // 0 = none, 5, 10, 15, 30, 60
  completed: boolean;
  location: string;
  link: string;
  notes: string;
  subtasks: SubtaskItem[];
  attachments: EventAttachment[];
  isHoliday?: boolean;
  isGenerated?: boolean;
  createdAt: string;
}

export type TaskCategory =
  | 'Homework'
  | 'Revision'
  | 'Practice'
  | 'Reading'
  | 'Assignments'
  | 'Projects'
  | 'Tests'
  | 'Research'
  | 'Personal'
  | 'Miscellaneous';

export type TaskViewMode =
  | 'list'
  | 'board'
  | 'calendar'
  | 'timeline'
  | 'priority'
  | 'today'
  | 'upcoming'
  | 'completed'
  | 'overdue';

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  subject: CategoryId;
  chapter: string;
  category: TaskCategory;
  priority: PriorityLevel;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:MM
  estimatedMinutes: number;
  actualMinutes: number;
  checklist: SubtaskItem[];
  attachments: string[];
  notes: string;
  tags: string[];
  reminderMinutes: number;
  recurrence: RecurrenceType;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export type NoteKind =
  | 'quick'
  | 'subject'
  | 'chapter'
  | 'formula'
  | 'question'
  | 'revision'
  | 'strategy';

export interface NoteVersion {
  id: string;
  savedAt: string;
  content: string;
  title: string;
}

export type StudyAttachmentKind = 'pdf' | 'image' | 'notes-file' | 'sketch';

export interface AnnotationStroke {
  id: string;
  tool: 'pen' | 'highlighter';
  color: string;
  width: number;
  points: Array<{ x: number; y: number }>;
  page?: number;
}

export interface AnnotationTextPin {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  page?: number;
}

export interface StudyAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: StudyAttachmentKind;
  createdAt: string;
  previewDataUrl?: string;
  textContent?: string;
  strokes: AnnotationStroke[];
  textPins: AnnotationTextPin[];
  marginNotes: string;
}

export interface NoteEntry {
  id: string;
  title: string;
  kind: NoteKind;
  subject: CategoryId;
  chapter: string;
  folder: string;
  tags: string[];
  favorite: boolean;
  content: string;
  updatedAt: string;
  versions: NoteVersion[];
  attachments?: StudyAttachment[];
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  mood: 'calm' | 'focused' | 'energized' | 'tired' | 'reflective';
  studyHighlights: string;
  challenges: string;
  tomorrowFocus: string;
  updatedAt: string;
}

export interface FocusSessionRecord {
  id: string;
  subject: CategoryId;
  taskTitle: string;
  mode: 'focus' | 'short-break' | 'long-break';
  plannedMinutes: number;
  actualMinutes: number;
  completed: boolean;
  interrupted: boolean;
  startedAt: string;
  endedAt: string;
  date: string; // YYYY-MM-DD
}

export interface StopwatchLap {
  id: string;
  index: number;
  splitMs: number;
  totalMs: number;
}

export interface CountdownTimerItem {
  id: string;
  label: string;
  durationSeconds: number;
  remainingSeconds: number;
  running: boolean;
  endTimestamp: number | null;
}

export interface AlarmItem {
  id: string;
  time: string; // HH:MM
  label: string;
  days: number[]; // 0=Sun..6=Sat
  enabled: boolean;
  gentleWake: boolean;
  soundType: 'chime' | 'bell' | 'warm-chord';
  snoozedUntil?: number | null;
}

export interface ExamChapter {
  id: string;
  title: string;
  completed: boolean;
  revisedCount: number;
  importantNotes: string;
}

export interface MockTestRecord {
  id: string;
  title: string;
  date: string;
  score: number;
  maxScore: number;
  notes: string;
}

export interface ExamItem {
  id: string;
  title: string;
  examType: 'School Exam' | 'Unit Test' | 'Final Exam' | 'Competitive Exam' | 'Assignment Milestone';
  subject: CategoryId;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  location: string;
  targetScore: string;
  chapters: ExamChapter[];
  mockTests: MockTestRecord[];
  importantQuestions: string[];
}

export type GoalPeriod = 'daily' | 'weekly' | 'monthly' | 'academic' | 'subject' | 'chapter' | 'revision' | 'reading';

export interface GoalItem {
  id: string;
  title: string;
  period: GoalPeriod;
  subject?: CategoryId;
  currentValue: number;
  targetValue: number;
  unit: string;
  deadline?: string;
  paused: boolean;
}

export interface HabitItem {
  id: string;
  title: string;
  category: string;
  targetDaysPerWeek: number;
  completedDates: string[]; // YYYY-MM-DD
  paused: boolean;
  reminderTime?: string;
}

export type SoundCategory = 'Rain' | 'Nature' | 'Environmental' | 'Noise' | 'Atmospheric';

export interface AmbientSoundDef {
  id: string;
  name: string;
  category: SoundCategory;
  description: string;
  synthMode:
    | 'rain-gentle'
    | 'rain-heavy'
    | 'rain-window'
    | 'rain-roof'
    | 'rain-forest'
    | 'rain-thunder'
    | 'nature-forest'
    | 'nature-birds'
    | 'nature-ocean'
    | 'nature-river'
    | 'nature-wind'
    | 'nature-crickets'
    | 'env-library'
    | 'env-cafe'
    | 'env-fireplace'
    | 'env-clock'
    | 'env-fan'
    | 'env-train'
    | 'env-cabin'
    | 'env-city'
    | 'noise-white'
    | 'noise-pink'
    | 'noise-brown'
    | 'noise-green'
    | 'noise-blue'
    | 'noise-violet'
    | 'noise-grey'
    | 'atmo-space'
    | 'atmo-synth'
    | 'atmo-underwater'
    | 'atmo-drone';
}

export interface SoundMixProfile {
  id: string;
  name: string;
  description: string;
  levels: Record<string, number>; // soundId -> 0..100
  isPreset?: boolean;
}

export type MusicCategory =
  | 'Classical Music'
  | 'Piano Instrumentals'
  | 'Ambient Music'
  | 'Lo-fi Instrumentals'
  | 'Cinematic Instrumentals'
  | 'Acoustic Instrumentals'
  | 'Peaceful Music'
  | 'Relaxing Music'
  | 'Minimal Electronic'
  | 'Meditation Music'
  | 'Focus Music'
  | 'Orchestral Instrumentals'
  | 'Nature-Inspired Music';

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  category: MusicCategory;
  durationSec: number;
  bpm: number;
  scaleNotes: number[];
  synthTimbre: 'piano' | 'rhodes' | 'pad' | 'acoustic' | 'orchestral' | 'minimal';
  coverUrl: string;
}

export interface PlaylistItem {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  createdAt: string;
}

export interface BlogArticle {
  id: string;
  title: string;
  category:
    | 'Study Techniques'
    | 'Time Management'
    | 'Productivity'
    | 'Examination Preparation'
    | 'Note-Making'
    | 'Revision Strategies'
    | 'Mathematics'
    | 'Physics'
    | 'Chemistry'
    | 'Science'
    | 'Academic Motivation'
    | 'Student Lifestyle';
  author: string;
  publishedDate: string;
  readMinutes: number;
  featured?: boolean;
  coverUrl?: string;
  excerpt: string;
  body: string[];
  isPersonal?: boolean;
}

export interface SubjectPlanInput {
  id: string;
  category: CategoryId;
  chapters: string[];
  targetHoursPerWeek: number;
  examDate: string;
  priority: PriorityLevel;
  includeRevision: boolean;
  includePractice: boolean;
}

export interface StudySchedulerConfig {
  startDate: string;
  daysCount: number;
  dailyStartTime: string; // HH:MM
  dailyEndTime: string; // HH:MM
  sessionMinutes: number;
  breakMinutes: number;
  maxDailyStudyHours: number;
  avoidWeekends: boolean;
}

export type ThemeId =
  | 'pure-white'
  | 'midnight-black'
  | 'arctic-blue'
  | 'lavender-dream'
  | 'sage-green'
  | 'warm-beige'
  | 'ocean-blue'
  | 'sunset'
  | 'minimal-grey'
  | 'oled-black'
  | 'forest'
  | 'rose-quartz'
  | 'aurora'
  | 'cloud'
  | 'custom';

export interface ThemePreset {
  id: ThemeId;
  name: string;
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceSolid: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentFg: string;
}

export interface DashboardWidgetConfig {
  id: string;
  title: string;
  visible: boolean;
  size: 'sm' | 'md' | 'lg';
}

export interface AcademicTerm {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

export interface HolidayItem {
  id: string;
  date: string;
  name: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  type: 'study' | 'exam' | 'task' | 'timer' | 'system';
  read: boolean;
}

export type ColorModeChoice = 'white' | 'dark' | 'theme';

export type BackgroundIllustrationId =
  | 'alpine-mountains'
  | 'misty-forest'
  | 'aurora-peaks'
  | 'coastal-horizon'
  | 'none';

export type MistakeErrorType =
  | 'Conceptual Gap'
  | 'Formula / Sign Error'
  | 'Calculation Slip'
  | 'Misread Question'
  | 'Time Pressure';

export type MistakeStatus = 'needs-review' | 'practiced' | 'mastered';

export interface MistakeEntry {
  id: string;
  title: string;
  subject: CategoryId;
  chapter: string;
  source: string;
  errorType: MistakeErrorType;
  whatWentWrong: string;
  correctTakeaway: string;
  status: MistakeStatus;
  revisionCount: number;
  createdAt: string;
  updatedAt: string;
  attachments?: StudyAttachment[];
}

export interface BlockedSiteItem {
  id: string;
  domain: string;
  category: 'Social' | 'Video' | 'Gaming' | 'News' | 'Shopping' | 'Other';
  enabled: boolean;
  addedAt: string;
}

export interface BlockedAppItem {
  id: string;
  name: string;
  platform: 'Desktop' | 'Mobile' | 'All Devices';
  enabled: boolean;
  addedAt: string;
}

export interface BlockerWindow {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  enabled: boolean;
}

export interface BlockerSettings {
  linkToPomodoro: boolean;
  strictLockUntil: number | null;
  windows: BlockerWindow[];
}

export type FontFamilyChoice =
  | 'arial'
  | 'dm-sans'
  | 'plus-jakarta'
  | 'fraunces'
  | 'jetbrains-mono';

export type NumberFontFamilyChoice = 'match' | FontFamilyChoice;

export interface AppSettings {
  themeId: ThemeId;
  colorMode: 'light' | 'dark' | 'auto';
  colorModeChoice: ColorModeChoice;
  backgroundIllustration: BackgroundIllustrationId;
  parallaxEnabled: boolean;
  customTheme: {
    bg: string;
    surface: string;
    text: string;
    accent: string;
    calendarTint: string;
  };
  transparency: number; // 40..100
  blurIntensity: number; // 0..32
  borderRadius: number; // 6..24
  fontFamily: FontFamilyChoice;
  numberFontFamily: NumberFontFamilyChoice;
  fontSize: number; // 13..18
  density: 'compact' | 'comfortable' | 'spacious';
  animationsEnabled: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  // Audio
  defaultMusicVolume: number;
  defaultAmbientVolume: number;
  crossfadeSeconds: number;
  autoPlayFocusMusic: boolean;
  // Calendar
  firstDayOfWeek: 0 | 1; // 0 = Sun, 1 = Mon
  defaultCalendarView: CalendarViewMode;
  defaultEventDuration: number; // minutes
  timeFormat: '12h' | '24h';
  defaultReminderMinutes: number;
  showWeekends: boolean;
  academicYearLabel: string;
  timezone: string;
  // Timer
  pomodoroFocusMinutes: number;
  pomodoroShortBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  pomodoroSessionsBeforeLongBreak: number;
  pomodoroAutoTransition: boolean;
  pomodoroSoundEnabled: boolean;
  // Notifications
  doNotDisturb: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  browserNotifications: boolean;
  soundNotifications: boolean;
  // Dashboard
  dashboardLayout: 'balanced' | 'focus' | 'planner';
  userName: string;
  weatherCity: string;
  showWeatherWidget: boolean;
}

export interface WorkspaceData {
  id: string;
  name: string;
  events: StudyEvent[];
  tasks: TaskItem[];
  notes: NoteEntry[];
  journals: JournalEntry[];
  focusSessions: FocusSessionRecord[];
  exams: ExamItem[];
  goals: GoalItem[];
  habits: HabitItem[];
  alarms: AlarmItem[];
  countdowns: CountdownTimerItem[];
  soundProfiles: SoundMixProfile[];
  favoriteSounds: string[];
  recentSounds: string[];
  playlists: PlaylistItem[];
  favoriteTracks: string[];
  recentTracks: string[];
  bookmarkedArticles: string[];
  readArticles: Record<string, number>; // articleId -> progress 0..100
  personalArticles: BlogArticle[];
  subjectPlans: SubjectPlanInput[];
  terms: AcademicTerm[];
  holidays: HolidayItem[];
  categories: CategoryMeta[];
  widgets: DashboardWidgetConfig[];
  notifications: NotificationItem[];
  mistakes: MistakeEntry[];
  blockedSites: BlockedSiteItem[];
  blockedApps: BlockedAppItem[];
  blockerSettings: BlockerSettings;
}
