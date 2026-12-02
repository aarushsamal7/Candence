import {
  CreativePalette,
  DigitalPetState,
  DiaryBook,
  DiaryEntry,
  LifeAppointment,
  LifeChecklist,
  LifeContact,
  LifeGoalItem,
  LifeOccasion,
  LifeTimelineEvent,
  MediaLibraryItem,
  MediaPlaylist,
  MemoryAlbum,
  MemoryItem,
  MiniAppDefinition,
  PersonalCelebration,
  PersonalRoutine,
  ReadingBook,
  ReflectionEntry,
  ScrapbookProject,
  SubscriptionRecord,
  TravelTrip,
  UniverseHubFlags,
  WarrantyPurchaseRecord,
  WishlistCollectionItem,
} from '../types/omniaUniverse';

export const DEFAULT_UNIVERSE_HUBS: UniverseHubFlags = {
  diary: true,
  memories: true,
  scrapbook: true,
  'life-organiser': true,
  wishlist: true,
  travel: true,
  'media-library': true,
  'reading-room': true,
  milestones: true,
  'life-timeline': true,
  'pet-corner': true,
  'creative-studio': true,
  vault: true,
  curiosity: true,
  celebrations: true,
  routines: true,
  'virtual-room': true,
  reflection: true,
  'mini-apps': true,
  archive: true,
};

export const DIARY_WRITING_PROMPTS = [
  'What small moment today made you pause and smile?',
  'Which challenge taught you something unexpected about yourself this week?',
  'Describe a sensory detail from today—a sound, weather shift, or light pattern.',
  'If you could preserve one conversation or idea from today, what would it be?',
  'What are three quiet things going well in your life right now?',
  'Write an honest check-in about your current energy, focus, and hopes.',
];

export const DISCOVERY_POOL: Array<{
  id: string;
  category: 'Daily Fact' | 'Historical Event' | 'Science' | 'Vocabulary' | 'Quote' | 'Geography' | 'Astronomy' | 'Invention' | 'Book' | 'Historical Figure';
  title: string;
  detail: string;
}> = [
  { id: 'disc-1', category: 'Astronomy', title: 'Voyager 1’s Golden Record Time Capsule', detail: 'Launched in 1977, Voyager 1 carries copper-gold phonograph records with greetings in 55 languages and mathematical star-map coordinates over 24 billion km from Earth.' },
  { id: 'disc-2', category: 'Daily Fact', title: 'Library of Alexandria’s Indexing System', detail: 'Callimachus created the Pinakes—the ancient world’s first multi-volume subject-and-author library catalog spanning 120 scrolls.' },
  { id: 'disc-3', category: 'Science', title: 'Octopuses Edit Their Own RNA', detail: 'Cephalopods extensively recode neural RNA transcripts rather than waiting for slow DNA mutations, supporting remarkable neural plasticity.' },
  { id: 'disc-4', category: 'Vocabulary', title: 'Sonder (n.)', detail: 'The realization that each passerby lives a vivid, intricate inner life full of memories, worries, and ambitions equal to your own.' },
  { id: 'disc-5', category: 'Geography', title: 'Lake Baikal Holds 20% of Unfrozen Freshwater', detail: 'At 1,642 meters deep in Siberia, ancient rift-lake Baikal contains more liquid freshwater than all five North American Great Lakes combined.' },
  { id: 'disc-6', category: 'Historical Event', title: '1968 Earthrise Photograph', detail: 'Apollo 8 astronaut William Anders captured Earth rising above the barren lunar horizon, reshaping global environmental consciousness.' },
  { id: 'disc-7', category: 'Invention', title: 'Antikythera Mechanism (~100 BCE)', detail: 'A bronze geared analog computer from ancient Greece with 30+ meshing epicyclic gears predicting lunar phases, eclipses, and Olympiad cycles.' },
  { id: 'disc-8', category: 'Historical Figure', title: 'Maryam Mirzakhani (1977–2017)', detail: 'Mathematician who explored hyperbolic surfaces and Teichmüller dynamics, becoming the first woman awarded the Fields Medal in 2014.' },
  { id: 'disc-9', category: 'Book', title: 'Gödel, Escher, Bach — Douglas Hofstadter', detail: 'An interdisciplinary exploration weaving fugues, self-referential paradoxes, recursion, and symmetry across music, art, and mathematics.' },
  { id: 'disc-10', category: 'Quote', title: '“How we spend our days is, of course, how we spend our lives.”', detail: 'Attributed to Annie Dillard — a reminder that small daily rituals quietly compose your long-term biography.' },
  { id: 'disc-11', category: 'Vocabulary', title: 'Petrichor (n.)', detail: 'The earthy, comforting scent released when rain falls onto warm dry stone or soil, caused by plant oils and geosmin.' },
  { id: 'disc-12', category: 'Astronomy', title: 'Neptune Completed Its First Orbit Since Discovery in 2011', detail: 'First mathematically predicted in 1846, Neptune takes 164.8 Earth years to circle the Sun once.' },
];

export const RANDOM_COUNTRIES = [
  { name: 'Japan', capital: 'Tokyo', region: 'East Asia', highlight: 'Shinkansen high-speed rail, Kyoto cedar temples, and Mount Fuji.' },
  { name: 'Iceland', capital: 'Reykjavík', region: 'North Atlantic', highlight: 'Geothermal lagoons, black-sand basalt beaches, and aurora borealis.' },
  { name: 'Norway', capital: 'Oslo', region: 'Scandinavia', highlight: 'Deep glacial fjords, midnight sun in Tromsø, and minimalist timber architecture.' },
  { name: 'Switzerland', capital: 'Bern', region: 'Central Europe', highlight: 'Alpine railway passes, CERN particle physics hub in Geneva, and Lake Lucerne.' },
  { name: 'Peru', capital: 'Lima', region: 'South America', highlight: 'Andean cloud forests, Sacred Valley, and Machu Picchu stone astronomy.' },
  { name: 'New Zealand', capital: 'Wellington', region: 'Oceania', highlight: 'Milford Sound fjords, dark-sky stargazing reserves at Aoraki, and alpine trails.' },
];

export const DEFAULT_DIARIES: DiaryBook[] = [
  {
    id: 'db-daily',
    name: 'Personal Chronicle',
    purpose: 'Everyday life reflections, quiet moments & gratitude',
    theme: 'paper',
    coverColor: '#b45309',
    accentColor: '#d97706',
    fontStyle: 'serif',
    bgPattern: 'ruled',
    isPrivate: false,
  },
  {
    id: 'db-private',
    name: 'Locked Inner Sanctuary',
    purpose: 'Encrypted & private thoughts behind passphrase protection',
    theme: 'leather',
    coverColor: '#1e293b',
    accentColor: '#38bdf8',
    fontStyle: 'sans',
    bgPattern: 'dots',
    isPrivate: true,
  },
];

export const DEFAULT_DIARY_ENTRIES: DiaryEntry[] = [
  {
    id: 'de-welcome',
    diaryId: 'db-daily',
    date: '2026-12-01',
    createdAt: '2026-12-01T08:30:00Z',
    updatedAt: '2026-12-01T08:30:00Z',
    title: 'First Page in the New Digital Universe',
    body: 'Today feels crisp and clear. Organized my study blocks in the morning, set out an evening walk, and started gathering favorite books and travel plans into one calm personal archive.',
    mood: 'Calm & Inspired',
    category: 'Daily Life',
    tags: ['reflection', 'winter', 'focus'],
    location: 'Home Desk',
    weather: 'Clear Crisp Morning · 14°C',
    favorite: true,
    bookmarked: true,
    archived: false,
    locked: false,
    hiddenFolder: '',
    attachments: [],
    history: [],
  },
];

export const DEFAULT_MEMORY_ALBUMS: MemoryAlbum[] = [
  {
    id: 'alb-2026',
    title: '2026 Highlights',
    kind: 'Yearly',
    year: '2026',
    description: 'Favorite snapshots, study milestones & peaceful weekend walks.',
    layout: 'masonry',
    isPrivate: false,
    isHidden: false,
    lockedWithVault: false,
    sharingMode: 'private',
  },
  {
    id: 'alb-travel',
    title: 'Mountain & Horizon Escapes',
    kind: 'Travel',
    year: '2025',
    description: 'Scenic peaks, trains, and golden-hour horizons.',
    layout: 'grid',
    isPrivate: false,
    isHidden: false,
    lockedWithVault: false,
    sharingMode: 'family',
  },
];

export const DEFAULT_MEMORY_ITEMS: MemoryItem[] = [
  {
    id: 'mem-1',
    albumId: 'alb-2026',
    title: 'Morning Study Desk Light',
    caption: 'Early sunlight across notebooks before a deep focus block.',
    description: 'Quiet desk setup overlooking distant mountain ridges.',
    mediaType: 'image',
    mimeType: 'image/png',
    sizeBytes: 1024,
    signatureHash: 'seed-desk-01',
    date: '2026-12-01',
    people: ['Self'],
    tags: ['desk', 'morning', 'calm'],
    location: 'Home Study',
    lat: 37.77,
    lon: -122.41,
    favorite: true,
    annotationText: 'Started OMNIA Personal Universe journal here.',
    previewDataUrl: '/assets/aistudio/image_1ee3db18.png',
    deletedAt: null,
  },
  {
    id: 'mem-2',
    albumId: 'alb-travel',
    title: 'Highland Ridge Dawn',
    caption: 'On-this-day memory from last year’s dawn hike.',
    description: 'Clean cold mountain air and mist rolling beneath the pass.',
    mediaType: 'image',
    mimeType: 'image/png',
    sizeBytes: 1024,
    signatureHash: 'seed-ridge-02',
    date: '2025-12-01',
    people: ['Family'],
    tags: ['mountains', 'travel', 'dawn'],
    location: 'Alpine Pass',
    lat: 46.55,
    lon: 7.98,
    favorite: true,
    annotationText: 'One year ago today!',
    previewDataUrl: '/assets/aistudio/image_b762dd80.png',
    deletedAt: null,
  },
];

export const DEFAULT_SCRAPBOOKS: ScrapbookProject[] = [
  {
    id: 'sb-main',
    title: '2026 Visual Keepsake Book',
    coverColor: '#0f766e',
    subtitle: 'Washi tape, snapshots, stickers & personal collages',
    updatedAt: '2026-12-01T10:00:00Z',
    pages: [
      {
        id: 'sbp-1',
        title: 'Winter Chapter Opening',
        backgroundTexture: 'cream-paper',
        elements: [
          {
            id: 'sbe-1',
            kind: 'washi',
            x: 70,
            y: 28,
            width: 170,
            height: 26,
            rotation: -6,
            zIndex: 3,
            content: 'WINTER MEMORIES',
            frameStyle: 'none',
            color: '#99f6e4',
            cropMode: 'cover',
          },
          {
            id: 'sbe-2',
            kind: 'photo',
            x: 65,
            y: 52,
            width: 220,
            height: 170,
            rotation: -2,
            zIndex: 1,
            content: '/assets/aistudio/image_1ee3db18.png',
            frameStyle: 'polaroid',
            color: '#ffffff',
            cropMode: 'cover',
          },
          {
            id: 'sbe-3',
            kind: 'text',
            x: 330,
            y: 80,
            width: 230,
            height: 110,
            rotation: 1,
            zIndex: 2,
            content: 'Slow mornings, steady progress, and snapshots worth keeping forever.',
            frameStyle: 'rounded',
            color: '#fef3c7',
            cropMode: 'cover',
          },
          {
            id: 'sbe-4',
            kind: 'stamp',
            x: 420,
            y: 225,
            width: 115,
            height: 44,
            rotation: -9,
            zIndex: 4,
            content: 'ARCHIVED · 2026',
            frameStyle: 'none',
            color: '#be123c',
            cropMode: 'cover',
          },
        ],
      },
    ],
  },
];

export const DEFAULT_APPOINTMENTS: LifeAppointment[] = [
  { id: 'apt-1', title: 'Annual Eye & Health Checkup', date: '2026-12-12', time: '10:30', location: 'City Health Clinic', category: 'Health', notes: 'Bring glasses prescription card.', completed: false },
];

export const DEFAULT_OCCASIONS: LifeOccasion[] = [
  { id: 'occ-1', title: 'Family Winter Dinner', kind: 'Family Occasion', date: '2026-12-21', annualRecurring: false, person: 'Family', notes: 'Dessert & board games evening.' },
  { id: 'occ-2', title: 'Passport Validity Check', kind: 'Document Expiry', date: '2027-01-15', annualRecurring: false, person: 'Self', notes: 'Verify 6-month travel window.' },
];

export const DEFAULT_CHECKLISTS: LifeChecklist[] = [
  {
    id: 'chk-1',
    title: 'Weekend Errands & Home Prep',
    kind: 'Errands',
    items: [
      { id: 'ci-1', text: 'Pick up fountain pen ink & grid notebooks', done: false, priority: 'medium' },
      { id: 'ci-2', text: 'Organize desk cables & archive autumn receipts', done: true, priority: 'low' },
    ],
  },
  {
    id: 'chk-2',
    title: 'All-Weather Trip Carry-On List',
    kind: 'Travel Prep',
    items: [
      { id: 'ci-3', text: 'Universal USB-C GaN charger + power bank', done: false, priority: 'high' },
      { id: 'ci-4', text: 'Compact umbrella & offline itinerary PDF', done: false, priority: 'high' },
    ],
  },
];

export const DEFAULT_CONTACTS: LifeContact[] = [
  { id: 'con-1', name: 'Dr. Maya Rao', relation: 'Family Physician', phone: '+1 (555) 014-8820', email: 'clinic@example.org', birthday: '1979-04-12', notes: 'Morning appointments preferred.' },
];

export const DEFAULT_SUBSCRIPTIONS: SubscriptionRecord[] = [
  { id: 'sub-1', name: 'Spotify Student', amount: 5.99, currency: 'USD', billingCycle: 'monthly', renewalDate: '2026-12-15', category: 'Music', active: true },
  { id: 'sub-2', name: 'Cloud Storage Plan', amount: 19.99, currency: 'USD', billingCycle: 'yearly', renewalDate: '2027-03-01', category: 'Storage', active: true },
];

export const DEFAULT_WARRANTIES: WarrantyPurchaseRecord[] = [
  { id: 'war-1', item: 'Noise-Cancelling Study Headphones', store: 'AudioLab', purchaseDate: '2026-11-18', price: 249, warrantyUntil: '2028-11-18', returnBy: '2026-12-18', notes: 'Serial saved in Safe.' },
];

export const DEFAULT_WISHLIST_ITEMS: WishlistCollectionItem[] = [
  {
    id: 'wli-1',
    title: 'Fountain Pen & Archival Tomoe River Notebook',
    collectionKind: 'Wishlist',
    customCategory: 'Stationery',
    coverUrl: '',
    rating: 5,
    priority: 'medium',
    priceNote: '$48',
    sourceUrl: '',
    notes: 'Fine nib for personal diary & sketching.',
    purchased: false,
    isPrivate: false,
    shareable: true,
  },
  {
    id: 'wli-2',
    title: 'Cosmos — Carl Sagan (Illustrated Edition)',
    collectionKind: 'Books',
    customCategory: 'Astronomy',
    coverUrl: '',
    rating: 5,
    priority: 'high',
    priceNote: '$32',
    sourceUrl: '',
    notes: 'For Sunday evening Reading Room sessions.',
    purchased: false,
    isPrivate: false,
    shareable: true,
  },
];

export const DEFAULT_TRIPS: TravelTrip[] = [
  {
    id: 'trp-kyoto',
    title: 'Kyoto & Arashiyama Autumn Walk',
    country: 'Japan',
    city: 'Kyoto',
    startDate: '2025-11-10',
    endDate: '2025-11-15',
    lat: 35.0116,
    lon: 135.7681,
    isWishlistDestination: false,
    isPrivate: false,
    coverEmojiOrColor: '#0284c7',
    journalNotes: 'Early morning walk through bamboo groves before sunrise; quiet matcha tea overlooking the river.',
    itinerary: [
      { id: 'it-1', dayLabel: 'Day 1', time: '06:30', activity: 'Arashiyama Bamboo Grove sunrise walk' },
      { id: 'it-2', dayLabel: 'Day 2', time: '14:00', activity: 'Philosopher’s Path & Higashiyama bookstores' },
    ],
    packingList: [
      { id: 'pk-1', item: 'Comfortable walking shoes', packed: true },
      { id: 'pk-2', item: 'Portable tripod & spare SD card', packed: true },
    ],
    reservations: [
      { id: 'rs-1', kind: 'Hotel', code: 'KYT-4491', detail: 'Ryokan Cedar Courtyard', date: '2025-11-10' },
    ],
    expenses: [
      { id: 'ex-1', title: 'JR Rail Regional Pass', amount: 185, category: 'Transit' },
      { id: 'ex-2', title: 'Tea & Traditional Dinner', amount: 94, category: 'Food' },
    ],
    mediaNames: ['sunrise-bamboo.jpg'],
  },
  {
    id: 'trp-iceland',
    title: 'Aurora & Fjord Circuit',
    country: 'Iceland',
    city: 'Reykjavík',
    startDate: '2027-02-14',
    endDate: '2027-02-20',
    lat: 64.1466,
    lon: -21.9426,
    isWishlistDestination: true,
    isPrivate: false,
    coverEmojiOrColor: '#4f46e5',
    journalNotes: 'Wishlist route along the South Coast waterfalls and northern aurora observatory.',
    itinerary: [],
    packingList: [{ id: 'pk-3', item: 'Thermal base layers & camera gloves', packed: false }],
    reservations: [],
    expenses: [],
    mediaNames: [],
  },
];

export const DEFAULT_MEDIA_ITEMS: MediaLibraryItem[] = [
  {
    id: 'med-1',
    title: '3Blue1Brown — Essence of Linear Algebra Series',
    kind: 'Educational Video',
    category: 'Mathematics',
    creatorOrDirector: 'Grant Sanderson',
    description: 'Geometric intuition behind linear transformations, determinants, and eigenvectors.',
    artworkColor: '#0284c7',
    durationSeconds: 1800,
    progressSeconds: 640,
    rating: 5,
    favorite: true,
    watchLater: false,
    watchedCount: 2,
    timestampNotes: [
      { id: 'tn-1', seconds: 245, text: 'Basis vectors Î and ĵ visualization clarifies matrix columns.' },
    ],
  },
  {
    id: 'med-2',
    title: 'Nocturnal Vinyl — Deep Focus Mixtape',
    kind: 'Audio / Podcast',
    category: 'Ambient Audio',
    creatorOrDirector: 'Personal Archive',
    description: 'Saved instrumental study lecture / audio companion notes.',
    artworkColor: '#6d28d9',
    durationSeconds: 2400,
    progressSeconds: 0,
    rating: 5,
    favorite: false,
    watchLater: true,
    watchedCount: 0,
    timestampNotes: [],
  },
];

export const DEFAULT_MEDIA_PLAYLISTS: MediaPlaylist[] = [
  { id: 'mpl-1', name: 'Weekend Deep Curiosity Queue', description: 'Visual math, physics talks & documentaries', itemIds: ['med-1'] },
];

export const DEFAULT_BOOKS: ReadingBook[] = [
  {
    id: 'bk-principia-notes',
    title: 'On Learning & Clarity — Personal Reader Anthology',
    author: 'Curated Notes',
    category: 'Philosophy & Science',
    coverColor: '#1d4ed8',
    totalPages: 24,
    currentPage: 4,
    bookmarks: [4],
    highlights: [
      { id: 'bh-1', page: 2, passage: 'Understanding grows fastest when you alternate focused immersion with unhurried reflection.', note: 'Compare with spaced-repetition curve', color: '#fef08a' },
    ],
    chapterNotes: [
      { id: 'cn-1', chapter: 'Chapter 1: Attention Architecture', text: 'Quiet environments compound deep reading retention.' },
    ],
    quotes: ['“Simplicity is about subtracting the obvious and adding the meaningful.”'],
    review: 'Clean concise reference essays for slow reading.',
    rating: 5,
    textContent: `Chapter 1 — Attention Architecture\n\nEvery lasting discipline rests on how cleanly we protect our attention. Before reaching for complex tools, establish a quiet surface, define a single question worth answering, and let curiosity pull you forward.\n\nChapter 2 — The Art of Slow Reading\n\nUnlike skimming feeds, reading long-form books builds mental scaffolding. Pause at paragraphs that surprise you. Write margin notes in your own words rather than highlighting whole pages passively.\n\nChapter 3 — Memory & Synthesis\n\nReturn to bookmarked passages a week later. Notice which ideas still spark questions—those are the seeds of your personal essays, creative projects, and problem-solving intuition.`,
  },
];

export const DEFAULT_LIFE_GOALS: LifeGoalItem[] = [
  {
    id: 'lg-1',
    title: 'Speak Conversational Japanese Before Visiting Kyoto Again',
    kind: 'Skill',
    category: 'Languages',
    horizon: '2027',
    progressPct: 35,
    completed: false,
    isPrivate: false,
    progressJournal: [{ id: 'pgj-1', date: '2026-11-20', note: 'Finished Hiragana & Katakana fluency.' }],
  },
  {
    id: 'lg-2',
    title: 'Watch the Northern Lights Under Clear Arctic Skies',
    kind: 'Bucket List',
    category: 'Experiences',
    horizon: 'Winter 2027',
    progressPct: 20,
    completed: false,
    isPrivate: false,
    progressJournal: [],
  },
];

export const DEFAULT_TIMELINE_EVENTS: LifeTimelineEvent[] = [
  {
    id: 'lte-1',
    year: '2024',
    date: '2024-06-15',
    title: 'First Major Independent Science & Coding Project Showcase',
    category: 'Achievement',
    description: 'Presented interactive physics simulation and won departmental honors.',
    isPrivate: false,
  },
  {
    id: 'lte-2',
    year: '2026',
    date: '2026-12-01',
    title: 'Launched Personal Digital Universe & Study Command System',
    category: 'Personal Milestone',
    description: 'Unified academic planner, digital diary, memory vault, and creative workspace.',
    isPrivate: false,
  },
];

export const DEFAULT_PET_STATE: DigitalPetState = {
  enabled: true,
  species: 'Fox',
  name: 'Kibo',
  happiness: 84,
  energy: 78,
  xp: 120,
  environment: 'Sunlit Desk',
  unlockedAccessories: ['Reading Glasses', 'Cozy Scarf', 'Star Pin'],
  equippedAccessory: 'Cozy Scarf',
  roomDecorations: ['Stacked Books', 'Paper Lantern', 'Mini Succulent'],
  gardenPlants: [
    { id: 'gp-1', name: 'Silver Fern', stage: 'Blooming', wateredAt: '2026-12-01' },
    { id: 'gp-2', name: 'Moonflower Sprout', stage: 'Sprout', wateredAt: '2026-12-01' },
  ],
  journal: [
    { id: 'pj-1', date: '2026-12-01', note: 'Kibo curled up beside your lamp while you reviewed calculus notes.' },
  ],
};

export const DEFAULT_PALETTES: CreativePalette[] = [
  { id: 'pal-alpine', name: 'Alpine Glass', colors: ['#0f172a', '#2563eb', '#38bdf8', '#e2e8f0', '#f8fafc'] },
  { id: 'pal-botanical', name: 'Sage & Cedar', colors: ['#14532d', '#16a34a', '#bbf7d0', '#fef3c7', '#78350f'] },
  { id: 'pal-sunset', name: 'Twilight Amber', colors: ['#1e1b4b', '#7c3aed', '#f43f5e', '#fb923c', '#fde68a'] },
];

export const DEFAULT_CELEBRATIONS: PersonalCelebration[] = [
  {
    id: 'cel-1',
    title: 'End-of-Term Study Victory Gathering',
    date: '2026-12-22',
    themeColor: '#0284c7',
    themeStyle: 'Warm Botanical',
    venue: 'Home Rooftop Conservatory',
    invitationHeadline: 'You Are Warmly Invited!',
    invitationMessage: 'Join us for warm cocoa, acoustic playlists, and celebrating a full semester of hard work.',
    guests: [
      { id: 'g1', name: 'Riya', rsvp: 'Attending' },
      { id: 'g2', name: 'Kabir', rsvp: 'Invited' },
    ],
    gifts: [{ id: 'gf1', item: 'Polaroid Film Pack', forOrFrom: 'Group Keepsake', purchased: true }],
    checklist: [
      { id: 'cc1', task: 'Finalize acoustic playlist & string lights', done: true },
      { id: 'cc2', task: 'Print greeting cards', done: false },
    ],
    decorationNotes: 'Warm string lights, botanical table runner, instant photo wall.',
    archived: false,
  },
];

export const DEFAULT_ROUTINES: PersonalRoutine[] = [
  {
    id: 'rt-morning',
    title: 'Grounded Morning Launch',
    kind: 'Morning',
    reminderTime: '07:00',
    restWeekdays: [0],
    steps: [
      { id: 'rs-1', title: 'Hydrate & natural daylight (5 min)', minutes: 5 },
      { id: 'rs-2', title: 'Review today’s Study Calendar priorities', minutes: 5 },
      { id: 'rs-3', title: 'Quick stretch & desk reset', minutes: 5 },
    ],
    completionsByDate: { '2026-12-01': ['rs-1', 'rs-2'] },
    notes: 'Avoid checking social feeds before step 2.',
  },
  {
    id: 'rt-evening',
    title: 'Calm Evening Wind-Down',
    kind: 'Evening',
    reminderTime: '22:00',
    restWeekdays: [],
    steps: [
      { id: 'rs-4', title: 'Log 3 lines in Digital Diary', minutes: 5 },
      { id: 'rs-5', title: 'Read 10 pages in Reading Room', minutes: 15 },
    ],
    completionsByDate: {},
    notes: 'Warm lamp lighting only.',
  },
];

export const DEFAULT_REFLECTIONS: ReflectionEntry[] = [
  {
    id: 'ref-1',
    kind: 'Gratitude',
    date: '2026-12-01',
    title: 'Quiet Consistency Beats Bursts',
    body: 'Noticed how much calmer exams feel when revision happens in small daily increments instead of last-minute rushes.',
    gratitudeItems: ['Warm morning coffee', 'Supportive study partners', 'Clear winter sky'],
    isPrivate: false,
  },
];

export const DEFAULT_MINI_APPS: MiniAppDefinition[] = [
  {
    id: 'ma-weighted',
    name: 'Exam Weighted Score Calculator',
    kind: 'Calculator',
    description: 'Compute final weighted percentages using custom quiz/midterm/final weights.',
    accentColor: '#2563eb',
    hidden: false,
    isPrivate: false,
    formulaExpr: 'a * 0.2 + b * 0.3 + c * 0.5',
    fields: [
      { id: 'a', name: 'Quizzes (%)', type: 'number' },
      { id: 'b', name: 'Midterm (%)', type: 'number' },
      { id: 'c', name: 'Final (%)', type: 'number' },
    ],
    records: [{ id: 'mr-1', values: { a: 88, b: 84, c: 92 } }],
  },
  {
    id: 'ma-sleep',
    name: 'Personal Sleep & Energy Tracker',
    kind: 'Tracker',
    description: 'Simple personal log of rest hours and morning clarity.',
    accentColor: '#10b981',
    hidden: false,
    isPrivate: false,
    fields: [
      { id: 'date', name: 'Date', type: 'text' },
      { id: 'hours', name: 'Hours Slept', type: 'number' },
      { id: 'rested', name: 'Felt Rested', type: 'checkbox' },
    ],
    records: [{ id: 'mr-2', values: { date: '2026-12-01', hours: 7.5, rested: true } }],
  },
];
