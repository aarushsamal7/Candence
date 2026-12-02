export type UniverseNavSection =
  | 'diary'
  | 'memories'
  | 'scrapbook'
  | 'life-organiser'
  | 'wishlist'
  | 'travel'
  | 'media-library'
  | 'reading-room'
  | 'milestones'
  | 'life-timeline'
  | 'pet-corner'
  | 'creative-studio'
  | 'vault'
  | 'curiosity'
  | 'celebrations'
  | 'routines'
  | 'virtual-room'
  | 'reflection'
  | 'mini-apps'
  | 'archive';

export type UniverseHubFlags = Record<UniverseNavSection, boolean>;

// 1. Digital Diary & Private Journal
export type DiaryThemeStyle = 'paper' | 'leather' | 'minimalist' | 'glass';

export interface DiaryMediaAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'video' | 'audio' | 'document';
  vaultBlobId?: string;
  inlinePreviewUrl?: string;
}

export interface DiaryVersionSnapshot {
  id: string;
  savedAt: string;
  title: string;
  body: string;
}

export interface DiaryBook {
  id: string;
  name: string;
  purpose: string;
  theme: DiaryThemeStyle;
  coverColor: string;
  accentColor: string;
  fontStyle: 'serif' | 'sans' | 'mono';
  bgPattern: 'ruled' | 'grid' | 'blank' | 'dots';
  isPrivate: boolean;
}

export interface DiaryEntry {
  id: string;
  diaryId: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  title: string;
  body: string;
  mood: string;
  category: string;
  tags: string[];
  location: string;
  weather: string;
  favorite: boolean;
  bookmarked: boolean;
  archived: boolean;
  locked: boolean;
  hiddenFolder: string;
  drawingDataUrl?: string;
  attachments: DiaryMediaAttachment[];
  history: DiaryVersionSnapshot[];
  encryptedPayload?: {
    v: 1;
    salt: string;
    iv: string;
    ciphertext: string;
    iterations: number;
  };
  cloudSyncedAt?: string;
}

// 2. Digital Memory Library
export type MemoryCollectionKind =
  | 'Yearly'
  | 'Monthly'
  | 'Event'
  | 'Birthday'
  | 'Holiday'
  | 'School Life'
  | 'Friendship'
  | 'Travel'
  | 'Family'
  | 'Achievement'
  | 'Custom';

export interface MemoryAlbum {
  id: string;
  title: string;
  kind: MemoryCollectionKind;
  year: string;
  description: string;
  coverItemId?: string;
  layout: 'grid' | 'masonry' | 'editorial';
  isPrivate: boolean;
  isHidden: boolean;
  lockedWithVault: boolean;
  sharingMode: 'private' | 'family' | 'friends' | 'link-readonly';
}

export interface MemoryItem {
  id: string;
  albumId: string;
  title: string;
  caption: string;
  description: string;
  mediaType: 'image' | 'video';
  mimeType: string;
  sizeBytes: number;
  signatureHash: string;
  date: string; // YYYY-MM-DD
  people: string[];
  tags: string[];
  location: string;
  lat?: number;
  lon?: number;
  favorite: boolean;
  annotationText: string;
  blobId?: string;
  previewDataUrl?: string;
  deletedAt?: string | null;
}

// 3. Digital Scrapbook Studio
export interface ScrapbookElement {
  id: string;
  kind: 'photo' | 'sticker' | 'washi' | 'text' | 'stamp' | 'shape' | 'drawing';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  content: string; // URL/text/emoji/SVG name/dataUrl
  frameStyle: 'none' | 'polaroid' | 'film' | 'rounded' | 'vintage';
  color: string;
  cropMode: 'cover' | 'contain';
}

export interface ScrapbookPage {
  id: string;
  title: string;
  backgroundTexture: 'cream-paper' | 'linen' | 'kraft' | 'grid-card' | 'midnight-ink';
  elements: ScrapbookElement[];
}

export interface ScrapbookProject {
  id: string;
  title: string;
  coverColor: string;
  subtitle: string;
  pages: ScrapbookPage[];
  updatedAt: string;
}

// 4. Personal Life Organiser
export interface LifeAppointment {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: string;
  notes: string;
  completed: boolean;
}

export interface LifeOccasion {
  id: string;
  title: string;
  kind: 'Birthday' | 'Anniversary' | 'Family Occasion' | 'Special Date' | 'Document Expiry' | 'Maintenance' | 'Return Deadline';
  date: string; // YYYY-MM-DD
  annualRecurring: boolean;
  person: string;
  notes: string;
}

export interface LifeChecklist {
  id: string;
  title: string;
  kind: 'Shopping' | 'Gift' | 'Errands' | 'Household' | 'Travel Prep' | 'Personal Project' | 'Event Planning';
  items: Array<{ id: string; text: string; done: boolean; priority?: string }>;
}

export interface LifeContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
  email: string;
  birthday: string;
  notes: string;
}

export interface EmergencyRecord {
  id: string;
  label: string;
  contactOrValue: string;
  notes: string;
  isPrivate: boolean;
}

export interface SubscriptionRecord {
  id: string;
  name: string;
  amount: number;
  currency: string;
  billingCycle: 'monthly' | 'yearly' | 'weekly';
  renewalDate: string;
  category: string;
  active: boolean;
}

export interface WarrantyPurchaseRecord {
  id: string;
  item: string;
  store: string;
  purchaseDate: string;
  price: number;
  warrantyUntil: string;
  returnBy: string;
  notes: string;
}

// 5. Wishlist & Collections
export type CollectionKind =
  | 'Wishlist'
  | 'Books'
  | 'Tech'
  | 'Games'
  | 'Travel Wishlist'
  | 'Clothing'
  | 'Personal Goals'
  | 'Gifts'
  | 'Websites'
  | 'Products'
  | 'Places'
  | 'Films & Series'
  | 'Music'
  | 'Creators'
  | 'Educational Resources';

export interface WishlistCollectionItem {
  id: string;
  title: string;
  collectionKind: CollectionKind;
  customCategory: string;
  coverUrl: string;
  rating: number; // 1..5
  priority: 'low' | 'medium' | 'high';
  priceNote: string;
  sourceUrl: string;
  notes: string;
  purchased: boolean;
  isPrivate: boolean;
  shareable: boolean;
}

// 6. Travel Memory & Trip Journal
export interface TravelTrip {
  id: string;
  title: string;
  country: string;
  city: string;
  startDate: string;
  endDate: string;
  lat: number; // -90..90 voluntary user entry
  lon: number; // -180..180 voluntary user entry
  isWishlistDestination: boolean;
  isPrivate: boolean;
  coverEmojiOrColor: string;
  journalNotes: string;
  itinerary: Array<{ id: string; dayLabel: string; activity: string; time: string }>;
  packingList: Array<{ id: string; item: string; packed: boolean }>;
  reservations: Array<{ id: string; kind: 'Flight' | 'Hotel' | 'Transit'; code: string; detail: string; date: string }>;
  expenses: Array<{ id: string; title: string; amount: number; category: string }>;
  mediaNames: string[];
}

// 7. Personal Media Library
export interface MediaTimestampNote {
  id: string;
  seconds: number;
  text: string;
}

export interface MediaLibraryItem {
  id: string;
  title: string;
  kind: 'Personal Video' | 'Educational Video' | 'Audio / Podcast' | 'Audiobook' | 'Film / Series Watchlist';
  category: string;
  creatorOrDirector: string;
  description: string;
  artworkColor: string;
  sourceUrl?: string;
  blobId?: string;
  durationSeconds: number;
  progressSeconds: number;
  rating: number; // 0..5
  favorite: boolean;
  watchLater: boolean;
  watchedCount: number;
  lastPlayedAt?: string;
  timestampNotes: MediaTimestampNote[];
}

export interface MediaPlaylist {
  id: string;
  name: string;
  description: string;
  itemIds: string[];
}

// 8. Digital Reading Room
export interface BookHighlight {
  id: string;
  page: number;
  passage: string;
  note: string;
  color: string;
}

export interface ReadingBook {
  id: string;
  title: string;
  author: string;
  category: string;
  coverColor: string;
  totalPages: number;
  currentPage: number;
  bookmarks: number[];
  highlights: BookHighlight[];
  chapterNotes: Array<{ id: string; chapter: string; text: string }>;
  quotes: string[];
  review: string;
  rating: number;
  textContent: string;
  blobId?: string;
  mimeType?: string;
  lastReadAt?: string;
}

// 9. Personal Goals & Life Milestones
export interface LifeGoalItem {
  id: string;
  title: string;
  kind: 'Long-Term Goal' | 'Short-Term Goal' | 'Bucket List' | 'Experience' | 'Skill' | 'Place to Visit' | 'Thing to Create';
  category: string;
  horizon: string;
  progressPct: number;
  completed: boolean;
  completedDate?: string;
  isPrivate: boolean;
  progressJournal: Array<{ id: string; date: string; note: string }>;
  photoPreviewUrl?: string;
}

// 10. Personal Profile & Life Timeline
export interface LifeTimelineEvent {
  id: string;
  year: string;
  date: string;
  title: string;
  category: 'Childhood' | 'School Years' | 'Achievement' | 'Certificate' | 'Personal Milestone' | 'Special Occasion';
  description: string;
  photoPreviewUrl?: string;
  isPrivate: boolean;
}

// 11. Digital Pet & Companion Corner
export interface DigitalPetState {
  enabled: boolean;
  species: 'Fox' | 'Owl' | 'Cat' | 'Red Panda' | 'Axolotl';
  name: string;
  happiness: number; // 0..100
  energy: number; // 0..100
  xp: number;
  environment: 'Sunlit Desk' | 'Alpine Cabin' | 'Starry Observatory' | 'Botanical Greenhouse';
  unlockedAccessories: string[];
  equippedAccessory: string;
  roomDecorations: string[];
  gardenPlants: Array<{ id: string; name: string; stage: 'Sprout' | 'Blooming' | 'Radiant'; wateredAt: string }>;
  journal: Array<{ id: string; date: string; note: string }>;
}

// 12. Personal Creative Studio
export interface CreativePalette {
  id: string;
  name: string;
  colors: string[];
}

export interface CreativeArtwork {
  id: string;
  title: string;
  kind: 'Painting / Doodle' | 'Poster' | 'Wallpaper' | 'Moodboard' | 'Sticker / Logo';
  dataUrl: string;
  createdAt: string;
}

// 13. Private Vault & Document Safe
export interface VaultFolder {
  id: string;
  name: string;
  permissionNote: string;
}

export interface VaultItemMeta {
  id: string;
  folderId: string;
  title: string;
  kind: 'note' | 'photo' | 'document' | 'credential-note';
  mimeType: string;
  sizeBytes: number;
  sensitiveWarning: boolean;
  createdAt: string;
  salt: string;
  iv: string;
}

export interface VaultAccessLog {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface VaultConfigState {
  initialized: boolean;
  passphraseVerifier?: {
    v: 1;
    salt: string;
    iv: string;
    ciphertext: string;
    iterations: number;
  };
  biometricCredentialId?: string;
  autoLockMinutes: number;
  folders: VaultFolder[];
  items: VaultItemMeta[];
  accessLog: VaultAccessLog[];
}

// 14. Daily Discovery & Personal Curiosity
export interface SavedDiscoveryItem {
  id: string;
  category: string;
  title: string;
  detail: string;
  savedAt: string;
  favorite: boolean;
}

// 15. Personal Event & Celebration Studio
export interface PersonalCelebration {
  id: string;
  title: string;
  date: string;
  themeColor: string;
  themeStyle: 'Warm Botanical' | 'Minimal Glass' | 'Midnight Gold' | 'Festive Confetti';
  venue: string;
  invitationHeadline: string;
  invitationMessage: string;
  guests: Array<{ id: string; name: string; rsvp: 'Invited' | 'Attending' | 'Declined' }>;
  gifts: Array<{ id: string; item: string; forOrFrom: string; purchased: boolean }>;
  checklist: Array<{ id: string; task: string; done: boolean }>;
  decorationNotes: string;
  archived: boolean;
}

// 16. Personal Habits & Routines
export interface PersonalRoutine {
  id: string;
  title: string;
  kind: 'Morning' | 'Evening' | 'Deep Study' | 'Wellness' | 'Custom';
  reminderTime: string;
  restWeekdays: number[]; // 0..6
  steps: Array<{ id: string; title: string; minutes: number }>;
  completionsByDate: Record<string, string[]>; // YYYY-MM-DD -> stepIds done
  notes: string;
}

// 17. Digital Home & Personal Environment
export interface VirtualRoomConfig {
  renderMode: '3d' | '2d';
  timeOfDay: 'morning' | 'afternoon' | 'sunset' | 'night';
  deskLampOn: boolean;
  accentHex: string;
  cameraPreset: 'overview' | 'desk' | 'bookshelf' | 'window';
  unlockedItems: string[];
}

// 18. Personal Reflection & Self-Expression
export interface ReflectionEntry {
  id: string;
  kind: 'Daily Reflection' | 'Weekly Review' | 'Monthly Review' | 'Gratitude' | 'Achievement & Challenge' | 'Free Thought';
  date: string;
  title: string;
  body: string;
  gratitudeItems: string[];
  isPrivate: boolean;
}

export interface FutureLetter {
  id: string;
  title: string;
  kind: 'Future Self' | 'Unsent Letter';
  writtenAt: string;
  unlockDate?: string; // YYYY-MM-DD
  body: string;
  isPrivate: boolean;
}

// 19. Custom Personal Mini-Applications
export type MiniAppTemplateKind =
  | 'Custom List'
  | 'Tracker'
  | 'Calculator'
  | 'Mini-Database'
  | 'Gallery'
  | 'Journal'
  | 'Form'
  | 'Widget';

export interface MiniAppDefinition {
  id: string;
  name: string;
  kind: MiniAppTemplateKind;
  description: string;
  accentColor: string;
  hidden: boolean;
  isPrivate: boolean;
  formulaExpr?: string; // e.g. "a * 0.4 + b * 0.6"
  fields: Array<{ id: string; name: string; type: 'text' | 'number' | 'checkbox' }>;
  records: Array<{ id: string; values: Record<string, string | number | boolean> }>;
}

// Root Universe State
export interface OmniaUniverseState {
  universeHubs: UniverseHubFlags;
  hiddenEntriesPrivateMode: boolean;

  // 1
  diaries: DiaryBook[];
  diaryEntries: DiaryEntry[];
  diaryReminderTime: string;

  // 2
  memoryAlbums: MemoryAlbum[];
  memoryItems: MemoryItem[];

  // 3
  scrapbooks: ScrapbookProject[];

  // 4
  appointments: LifeAppointment[];
  occasions: LifeOccasion[];
  checklists: LifeChecklist[];
  contacts: LifeContact[];
  emergencyRecords: EmergencyRecord[];
  subscriptions: SubscriptionRecord[];
  warranties: WarrantyPurchaseRecord[];

  // 5
  wishlistItems: WishlistCollectionItem[];

  // 6
  trips: TravelTrip[];

  // 7
  mediaItems: MediaLibraryItem[];
  mediaPlaylists: MediaPlaylist[];

  // 8
  books: ReadingBook[];

  // 9
  lifeGoals: LifeGoalItem[];

  // 10
  timelineEvents: LifeTimelineEvent[];
  timelineTheme: 'classic' | 'editorial' | 'glass';

  // 11
  pet: DigitalPetState;

  // 12
  palettes: CreativePalette[];
  artworks: CreativeArtwork[];

  // 13
  vault: VaultConfigState;

  // 14
  savedDiscoveries: SavedDiscoveryItem[];
  customCuriosities: Array<{ id: string; category: string; title: string; detail: string }>;

  // 15
  celebrations: PersonalCelebration[];

  // 16
  routines: PersonalRoutine[];

  // 17
  virtualRoom: VirtualRoomConfig;

  // 18
  reflections: ReflectionEntry[];
  futureLetters: FutureLetter[];
  personalPrinciples: string[];
  lifeLessons: string[];

  // 19
  miniApps: MiniAppDefinition[];

  // 20
  archiveCustomFolders: string[];
  lastBackupChecksum?: string;
  lastBackupAt?: string;
}
