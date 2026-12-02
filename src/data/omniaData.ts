import { NavSection } from '../types';
import {
  OmniaBookmark,
  OmniaChallenge,
  OmniaCustomWidget,
  OmniaDatabaseTable,
  OmniaGlossaryItem,
  OmniaKnowledgeEdge,
  OmniaKnowledgeNode,
  OmniaReward,
  OmniaSnippet,
  OmniaWhiteboardConnector,
  OmniaWhiteboardItem,
  OmniaWishlistItem,
} from '../types/omnia';
import { AutomationRule } from '../utils/omniaAutomation';

export interface PeriodicElement {
  number: number;
  symbol: string;
  name: string;
  mass: string;
  category:
    | 'nonmetal'
    | 'noble-gas'
    | 'alkali-metal'
    | 'alkaline-earth'
    | 'metalloid'
    | 'halogen'
    | 'transition-metal'
    | 'post-transition'
    | 'lanthanide'
    | 'actinide';
  row: number;
  col: number;
  phase: 'Solid' | 'Liquid' | 'Gas';
  summary: string;
}

// All 118 IUPAC elements
const RAW_ELEMENTS: Array<[number, string, string, string, PeriodicElement['category'], number, number, PeriodicElement['phase']]> = [
  [1,'H','Hydrogen','1.008','nonmetal',1,1,'Gas'],
  [2,'He','Helium','4.0026','noble-gas',1,18,'Gas'],
  [3,'Li','Lithium','6.94','alkali-metal',2,1,'Solid'],
  [4,'Be','Beryllium','9.0122','alkaline-earth',2,2,'Solid'],
  [5,'B','Boron','10.81','metalloid',2,13,'Solid'],
  [6,'C','Carbon','12.011','nonmetal',2,14,'Solid'],
  [7,'N','Nitrogen','14.007','nonmetal',2,15,'Gas'],
  [8,'O','Oxygen','15.999','nonmetal',2,16,'Gas'],
  [9,'F','Fluorine','18.998','halogen',2,17,'Gas'],
  [10,'Ne','Neon','20.180','noble-gas',2,18,'Gas'],
  [11,'Na','Sodium','22.990','alkali-metal',3,1,'Solid'],
  [12,'Mg','Magnesium','24.305','alkaline-earth',3,2,'Solid'],
  [13,'Al','Aluminium','26.982','post-transition',3,13,'Solid'],
  [14,'Si','Silicon','28.085','metalloid',3,14,'Solid'],
  [15,'P','Phosphorus','30.974','nonmetal',3,15,'Solid'],
  [16,'S','Sulfur','32.06','nonmetal',3,16,'Solid'],
  [17,'Cl','Chlorine','35.45','halogen',3,17,'Gas'],
  [18,'Ar','Argon','39.948','noble-gas',3,18,'Gas'],
  [19,'K','Potassium','39.098','alkali-metal',4,1,'Solid'],
  [20,'Ca','Calcium','40.078','alkaline-earth',4,2,'Solid'],
  [21,'Sc','Scandium','44.956','transition-metal',4,3,'Solid'],
  [22,'Ti','Titanium','47.867','transition-metal',4,4,'Solid'],
  [23,'V','Vanadium','50.942','transition-metal',4,5,'Solid'],
  [24,'Cr','Chromium','51.996','transition-metal',4,6,'Solid'],
  [25,'Mn','Manganese','54.938','transition-metal',4,7,'Solid'],
  [26,'Fe','Iron','55.845','transition-metal',4,8,'Solid'],
  [27,'Co','Cobalt','58.933','transition-metal',4,9,'Solid'],
  [28,'Ni','Nickel','58.693','transition-metal',4,10,'Solid'],
  [29,'Cu','Copper','63.546','transition-metal',4,11,'Solid'],
  [30,'Zn','Zinc','65.38','transition-metal',4,12,'Solid'],
  [31,'Ga','Gallium','69.723','post-transition',4,13,'Solid'],
  [32,'Ge','Germanium','72.630','metalloid',4,14,'Solid'],
  [33,'As','Arsenic','74.922','metalloid',4,15,'Solid'],
  [34,'Se','Selenium','78.971','nonmetal',4,16,'Solid'],
  [35,'Br','Bromine','79.904','halogen',4,17,'Liquid'],
  [36,'Kr','Krypton','83.798','noble-gas',4,18,'Gas'],
  [37,'Rb','Rubidium','85.468','alkali-metal',5,1,'Solid'],
  [38,'Sr','Strontium','87.62','alkaline-earth',5,2,'Solid'],
  [39,'Y','Yttrium','88.906','transition-metal',5,3,'Solid'],
  [40,'Zr','Zirconium','91.224','transition-metal',5,4,'Solid'],
  [41,'Nb','Niobium','92.906','transition-metal',5,5,'Solid'],
  [42,'Mo','Molybdenum','95.95','transition-metal',5,6,'Solid'],
  [43,'Tc','Technetium','(98)','transition-metal',5,7,'Solid'],
  [44,'Ru','Ruthenium','101.07','transition-metal',5,8,'Solid'],
  [45,'Rh','Rhodium','102.91','transition-metal',5,9,'Solid'],
  [46,'Pd','Palladium','106.42','transition-metal',5,10,'Solid'],
  [47,'Ag','Silver','107.87','transition-metal',5,11,'Solid'],
  [48,'Cd','Cadmium','112.41','transition-metal',5,12,'Solid'],
  [49,'In','Indium','114.82','post-transition',5,13,'Solid'],
  [50,'Sn','Tin','118.71','post-transition',5,14,'Solid'],
  [51,'Sb','Antimony','121.76','metalloid',5,15,'Solid'],
  [52,'Te','Tellurium','127.60','metalloid',5,16,'Solid'],
  [53,'I','Iodine','126.90','halogen',5,17,'Solid'],
  [54,'Xe','Xenon','131.29','noble-gas',5,18,'Gas'],
  [55,'Cs','Cesium','132.91','alkali-metal',6,1,'Solid'],
  [56,'Ba','Barium','137.33','alkaline-earth',6,2,'Solid'],
  [57,'La','Lanthanum','138.91','lanthanide',9,3,'Solid'],
  [58,'Ce','Cerium','140.12','lanthanide',9,4,'Solid'],
  [59,'Pr','Praseodymium','140.91','lanthanide',9,5,'Solid'],
  [60,'Nd','Neodymium','144.24','lanthanide',9,6,'Solid'],
  [61,'Pm','Promethium','(145)','lanthanide',9,7,'Solid'],
  [62,'Sm','Samarium','150.36','lanthanide',9,8,'Solid'],
  [63,'Eu','Europium','151.96','lanthanide',9,9,'Solid'],
  [64,'Gd','Gadolinium','157.25','lanthanide',9,10,'Solid'],
  [65,'Tb','Terbium','158.93','lanthanide',9,11,'Solid'],
  [66,'Dy','Dysprosium','162.50','lanthanide',9,12,'Solid'],
  [67,'Ho','Holmium','164.93','lanthanide',9,13,'Solid'],
  [68,'Er','Erbium','167.26','lanthanide',9,14,'Solid'],
  [69,'Tm','Thulium','168.93','lanthanide',9,15,'Solid'],
  [70,'Yb','Ytterbium','173.05','lanthanide',9,16,'Solid'],
  [71,'Lu','Lutetium','174.97','lanthanide',9,17,'Solid'],
  [72,'Hf','Hafnium','178.49','transition-metal',6,4,'Solid'],
  [73,'Ta','Tantalum','180.95','transition-metal',6,5,'Solid'],
  [74,'W','Tungsten','183.84','transition-metal',6,6,'Solid'],
  [75,'Re','Rhenium','186.21','transition-metal',6,7,'Solid'],
  [76,'Os','Osmium','190.23','transition-metal',6,8,'Solid'],
  [77,'Ir','Iridium','192.22','transition-metal',6,9,'Solid'],
  [78,'Pt','Platinum','195.08','transition-metal',6,10,'Solid'],
  [79,'Au','Gold','196.97','transition-metal',6,11,'Solid'],
  [80,'Hg','Mercury','200.59','transition-metal',6,12,'Liquid'],
  [81,'Tl','Thallium','204.38','post-transition',6,13,'Solid'],
  [82,'Pb','Lead','207.2','post-transition',6,14,'Solid'],
  [83,'Bi','Bismuth','208.98','post-transition',6,15,'Solid'],
  [84,'Po','Polonium','(209)','post-transition',6,16,'Solid'],
  [85,'At','Astatine','(210)','halogen',6,17,'Solid'],
  [86,'Rn','Radon','(222)','noble-gas',6,18,'Gas'],
  [87,'Fr','Francium','(223)','alkali-metal',7,1,'Solid'],
  [88,'Ra','Radium','(226)','alkaline-earth',7,2,'Solid'],
  [89,'Ac','Actinium','(227)','actinide',10,3,'Solid'],
  [90,'Th','Thorium','232.04','actinide',10,4,'Solid'],
  [91,'Pa','Protactinium','231.04','actinide',10,5,'Solid'],
  [92,'U','Uranium','238.03','actinide',10,6,'Solid'],
  [93,'Np','Neptunium','(237)','actinide',10,7,'Solid'],
  [94,'Pu','Plutonium','(244)','actinide',10,8,'Solid'],
  [95,'Am','Americium','(243)','actinide',10,9,'Solid'],
  [96,'Cm','Curium','(247)','actinide',10,10,'Solid'],
  [97,'Bk','Berkelium','(247)','actinide',10,11,'Solid'],
  [98,'Cf','Californium','(251)','actinide',10,12,'Solid'],
  [99,'Es','Einsteinium','(252)','actinide',10,13,'Solid'],
  [100,'Fm','Fermium','(257)','actinide',10,14,'Solid'],
  [101,'Md','Mendelevium','(258)','actinide',10,15,'Solid'],
  [102,'No','Nobelium','(259)','actinide',10,16,'Solid'],
  [103,'Lr','Lawrencium','(266)','actinide',10,17,'Solid'],
  [104,'Rf','Rutherfordium','(267)','transition-metal',7,4,'Solid'],
  [105,'Db','Dubnium','(268)','transition-metal',7,5,'Solid'],
  [106,'Sg','Seaborgium','(269)','transition-metal',7,6,'Solid'],
  [107,'Bh','Bohrium','(270)','transition-metal',7,7,'Solid'],
  [108,'Hs','Hassium','(277)','transition-metal',7,8,'Solid'],
  [109,'Mt','Meitnerium','(278)','transition-metal',7,9,'Solid'],
  [110,'Ds','Darmstadtium','(281)','transition-metal',7,10,'Solid'],
  [111,'Rg','Roentgenium','(282)','transition-metal',7,11,'Solid'],
  [112,'Cn','Copernicium','(285)','transition-metal',7,12,'Liquid'],
  [113,'Nh','Nihonium','(286)','post-transition',7,13,'Solid'],
  [114,'Fl','Flerovium','(289)','post-transition',7,14,'Solid'],
  [115,'Mc','Moscovium','(290)','post-transition',7,15,'Solid'],
  [116,'Lv','Livermorium','(293)','post-transition',7,16,'Solid'],
  [117,'Ts','Tennessine','(294)','halogen',7,17,'Solid'],
  [118,'Og','Oganesson','(294)','noble-gas',7,18,'Gas'],
];

export const PERIODIC_ELEMENTS: PeriodicElement[] = RAW_ELEMENTS.map(
  ([number, symbol, name, mass, category, row, col, phase]) => ({
    number,
    symbol,
    name,
    mass,
    category,
    row,
    col,
    phase,
    summary: `Atomic #${number} · ${category.replace('-', ' ')} · Standard atomic weight ${mass} u · Phase at STP: ${phase}.`,
  })
);

export const SCIENTIFIC_CONSTANTS = [
  { symbol: 'c', name: 'Speed of light in vacuum', value: '2.99792458 × 10⁸ m/s', category: 'Physics' },
  { symbol: 'h', name: 'Planck constant', value: '6.62607015 × 10⁻³⁴ J·s', category: 'Quantum' },
  { symbol: 'ħ', name: 'Reduced Planck constant', value: '1.054571817 × 10⁻³⁴ J·s', category: 'Quantum' },
  { symbol: 'G', name: 'Newtonian gravitational constant', value: '6.67430 × 10⁻¹¹ m³·kg⁻¹·s⁻²', category: 'Physics' },
  { symbol: 'e', name: 'Elementary charge', value: '1.602176634 × 10⁻¹⁹ C', category: 'Electromagnetism' },
  { symbol: 'N_A', name: 'Avogadro constant', value: '6.02214076 × 10²³ mol⁻¹', category: 'Chemistry' },
  { symbol: 'k_B', name: 'Boltzmann constant', value: '1.380649 × 10⁻²³ J/K', category: 'Thermodynamics' },
  { symbol: 'R', name: 'Molar gas constant', value: '8.314462618 J/(mol·K)', category: 'Chemistry' },
  { symbol: 'ε₀', name: 'Vacuum electric permittivity', value: '8.8541878128 × 10⁻¹² F/m', category: 'Electromagnetism' },
  { symbol: 'μ₀', name: 'Vacuum magnetic permeability', value: '1.25663706212 × 10⁻⁶ N/A²', category: 'Electromagnetism' },
  { symbol: 'σ', name: 'Stefan–Boltzmann constant', value: '5.670374419 × 10⁻⁸ W/(m²·K⁴)', category: 'Thermodynamics' },
  { symbol: 'm_e', name: 'Electron rest mass', value: '9.1093837015 × 10⁻³¹ kg', category: 'Quantum' },
  { symbol: 'm_p', name: 'Proton rest mass', value: '1.67262192369 × 10⁻²⁷ kg', category: 'Quantum' },
  { symbol: 'g', name: 'Standard acceleration of gravity', value: '9.80665 m/s²', category: 'Mechanics' },
];

export const HISTORICAL_TIMELINES = [
  {
    id: 'science',
    title: 'Scientific Revolutions',
    events: [
      { year: '1543', title: 'Heliocentric Model', detail: 'Copernicus publishes De revolutionibus orbium coelestium.' },
      { year: '1687', title: 'Principia Mathematica', detail: 'Isaac Newton formulates laws of motion and universal gravitation.' },
      { year: '1859', title: 'On the Origin of Species', detail: 'Charles Darwin outlines evolution by natural selection.' },
      { year: '1869', title: 'Periodic Table', detail: 'Dmitri Mendeleev organizes elements by atomic weight and periodicity.' },
      { year: '1905', title: 'Annus Mirabilis Papers', detail: 'Albert Einstein introduces special relativity and photoelectric effect.' },
      { year: '1953', title: 'DNA Double Helix', detail: 'Franklin, Watson & Crick uncover molecular genetics structure.' },
      { year: '2012', title: 'Higgs Boson Observed', detail: 'CERN confirms the Standard Model scalar boson at the LHC.' },
    ],
  },
  {
    id: 'computing',
    title: 'History of Computing',
    events: [
      { year: '1843', title: 'First Computer Algorithm', detail: 'Ada Lovelace writes Bernoulli sequence algorithm for Babbage’s Engine.' },
      { year: '1936', title: 'Turing Machine', detail: 'Alan Turing formalizes computability and decision problems.' },
      { year: '1947', title: 'Point-Contact Transistor', detail: 'Bell Labs replaces vacuum tubes with solid-state semiconductor switching.' },
      { year: '1969', title: 'ARPANET Link', detail: 'First packet-switched host-to-host message transmitted.' },
      { year: '1989', title: 'World Wide Web', detail: 'Tim Berners-Lee proposes hypertext information management at CERN.' },
      { year: '2017', title: 'Transformer Architecture', detail: 'Self-attention sequence modeling transforms machine intelligence.' },
    ],
  },
  {
    id: 'mathematics',
    title: 'Milestones in Mathematics',
    events: [
      { year: '300 BCE', title: 'Euclid’s Elements', detail: 'Axiomatic geometry laid down in 13 foundational books.' },
      { year: '820 CE', title: 'Al-Khwarizmi’s Algebra', detail: 'Systematic balancing & completion methods give algebra its name.' },
      { year: '1666', title: 'Method of Fluxions', detail: 'Newton & Leibniz independently invent differential & integral calculus.' },
      { year: '1736', title: 'Seven Bridges of Königsberg', detail: 'Euler pioneers graph theory and topological invariants.' },
      { year: '1931', title: 'Incompleteness Theorems', detail: 'Kurt Gödel proves limits of formal axiomatic arithmetic.' },
    ],
  },
];

export const WORLD_CLOCK_CITIES = [
  { id: 'utc', city: 'UTC / London', tz: 'Europe/London', lat: 51.5, lon: -0.12, region: 'Europe' },
  { id: 'nyc', city: 'New York', tz: 'America/New_York', lat: 40.71, lon: -74.0, region: 'Americas' },
  { id: 'sf', city: 'San Francisco', tz: 'America/Los_Angeles', lat: 37.77, lon: -122.41, region: 'Americas' },
  { id: 'del', city: 'New Delhi', tz: 'Asia/Kolkata', lat: 28.61, lon: 77.2, region: 'Asia' },
  { id: 'sin', city: 'Singapore', tz: 'Asia/Singapore', lat: 1.35, lon: 103.82, region: 'Asia' },
  { id: 'tok', city: 'Tokyo', tz: 'Asia/Tokyo', lat: 35.67, lon: 139.65, region: 'Asia' },
  { id: 'syd', city: 'Sydney', tz: 'Australia/Sydney', lat: -33.86, lon: 151.2, region: 'Oceania' },
  { id: 'par', city: 'Zurich / Paris', tz: 'Europe/Zurich', lat: 47.37, lon: 8.54, region: 'Europe' },
];

export const DAILY_CURIOSITIES = [
  {
    topic: 'Neuroscience',
    title: 'Spacing Effect Over Cramming',
    fact: 'Spaced repetition triggers long-term potentiation in hippocampal synapses, preserving up to 3x more recall after 30 days than single-night cramming.',
  },
  {
    topic: 'Astrophysics',
    title: 'Orbital Resonance of Jupiter’s Moons',
    fact: 'Io, Europa, and Ganymede orbit in an exact 4:2:1 Laplace resonance—every 1 orbit of Ganymede matches 2 of Europa and 4 of Io.',
  },
  {
    topic: 'Mathematics',
    title: 'Euler’s Identity Unifies Five Constants',
    fact: 'e^(iπ) + 1 = 0 links exponential growth, imaginary rotation, circle geometry, multiplicative identity, and additive zero in one equation.',
  },
  {
    topic: 'Thermodynamics',
    title: 'Carnot Efficiency Ceiling',
    fact: 'No heat engine operating between two thermal reservoirs can exceed η = 1 − T_cold / T_hot, measured in absolute Kelvin.',
  },
  {
    topic: 'Cognitive Science',
    title: 'The Feynman Compression Test',
    fact: 'Explaining a technical theorem without jargon immediately surfaces hidden conceptual gaps faster than passive rereading.',
  },
  {
    topic: 'Computer Science',
    title: 'Binary Search Logarithmic Scaling',
    fact: 'Searching 4 billion sorted records requires at most 32 comparisons via binary halving—log₂(2³²) = 32.',
  },
];

export const OMNIA_CHANGELOG = [
  {
    version: 'OMNIA 4.0',
    date: 'Release Wave',
    title: 'Personal Digital Environment, Labs & Knowledge Engine',
    highlights: [
      'Multi-Tab workspace bar, Split-Screen dual view, movable Floating PiP window, and Quick-Access Dock.',
      'Interactive Learning Labs: Pendulum & Projectile Physics, DC Circuit Sandbox, 3D Molecular Viewer, Solar System Orrery & Brain Training.',
      'Utilities Hub: Safe scientific & graphing calculator, polynomial solver, 8-category converter, QR SVG/PNG export, PDF & image tools, and 118-element Periodic Table.',
      'Knowledge Hub: Interactive Concept Graph with BFS shortest-path finder, Infinite Whiteboard, Custom Table Builder & Reading Trails.',
    ],
  },
  {
    version: 'OMNIA 3.8',
    date: 'Platform Core',
    title: 'PWA Installability, Accessibility & Deep Personalisation',
    highlights: [
      'Dyslexia-friendly font mode, color-blindness SVG filters, reduced transparency, reading focus mode & keyboard shortcut editor.',
      'Personal Automation Rule Builder with dry-run testing, approval gates & execution logs.',
      'Unified File & Media Centre indexed locally with version history, duplicate scan & storage breakdown.',
    ],
  },
];

export interface IntegrationEntry {
  id: string;
  name: string;
  category: 'Connected Live' | 'Study Portals & Embeds' | 'Data Portability' | 'Planned External OAuth';
  status: 'live' | 'embed' | 'export' | 'planned';
  description: string;
  actionLabel: string;
  targetNav?: NavSection;
  externalUrl?: string;
}

export const OMNIA_INTEGRATIONS: IntegrationEntry[] = [
  {
    id: 'firebase-auth',
    name: 'Firebase Auth & Cloud Study Groups',
    category: 'Connected Live',
    status: 'live',
    description: 'Real Google sign-in, shared study community spaces, live group creation and Firestore persistence.',
    actionLabel: 'Open Community',
    targetNav: 'community',
  },
  {
    id: 'spotify-oauth',
    name: 'Spotify OAuth Connection',
    category: 'Connected Live',
    status: 'live',
    description: 'Connect your real Spotify account via OAuth and browse playlists directly alongside focus sessions.',
    actionLabel: 'Open Spotify',
    targetNav: 'spotify',
  },
  {
    id: 'pwa-offline',
    name: 'Offline PWA Engine & File Vault',
    category: 'Connected Live',
    status: 'live',
    description: 'Local IndexedDB file storage and Service Worker offline shell caching.',
    actionLabel: 'Open File Centre',
    targetNav: 'files',
  },
  {
    id: 'desmos',
    name: 'Desmos Graphing Calculator',
    category: 'Study Portals & Embeds',
    status: 'embed',
    description: 'Launch interactive Desmos graphing calculator in a clean embedded frame or new browser tab.',
    actionLabel: 'Launch Portal',
    externalUrl: 'https://www.desmos.com/calculator',
  },
  {
    id: 'geogebra',
    name: 'GeoGebra Geometry & 3D',
    category: 'Study Portals & Embeds',
    status: 'embed',
    description: 'Open GeoGebra suite for Euclidean geometry, vectors, and calculus visualizations.',
    actionLabel: 'Launch Portal',
    externalUrl: 'https://www.geogebra.org/calculator',
  },
  {
    id: 'wolfram',
    name: 'WolframAlpha Computational Engine',
    category: 'Study Portals & Embeds',
    status: 'embed',
    description: 'Jump directly to WolframAlpha symbolic algebra, integrals, and chemical equations.',
    actionLabel: 'Open WolframAlpha',
    externalUrl: 'https://www.wolframalpha.com/',
  },
  {
    id: 'arxiv',
    name: 'arXiv & Google Scholar Search',
    category: 'Study Portals & Embeds',
    status: 'embed',
    description: 'Quick research launcher for preprints, citations, and peer-reviewed papers.',
    actionLabel: 'Open Scholar',
    externalUrl: 'https://scholar.google.com/',
  },
  {
    id: 'ics-export',
    name: 'Apple / Google Calendar (.ICS) Export',
    category: 'Data Portability',
    status: 'export',
    description: 'Download a standards-compliant .ics calendar file from your study schedule for any calendar app.',
    actionLabel: 'Download .ICS',
  },
  {
    id: 'obsidian-md',
    name: 'Obsidian & Markdown Bundle Export',
    category: 'Data Portability',
    status: 'export',
    description: 'Export all Notes and Mistake Notebook entries as clean YAML-frontmatter Markdown files.',
    actionLabel: 'Export Markdown',
  },
  {
    id: 'anki-tsv',
    name: 'Anki Flashcard Deck (.TSV) Export',
    category: 'Data Portability',
    status: 'export',
    description: 'Convert your Mistake Notebook & Glossary terms into an Anki-ready tab-separated deck.',
    actionLabel: 'Export Anki Deck',
  },
  {
    id: 'google-workspace',
    name: 'Google Drive, Docs & Calendar Sync',
    category: 'Planned External OAuth',
    status: 'planned',
    description: 'Requires Google Workspace OAuth scopes and consent provisioning before external file sync can run.',
    actionLabel: 'Requires OAuth Setup',
  },
  {
    id: 'notion-sync',
    name: 'Notion, Slack & Discord Webhooks',
    category: 'Planned External OAuth',
    status: 'planned',
    description: 'Requires external workspace OAuth credentials or bot webhooks not configured in this browser sandbox.',
    actionLabel: 'Requires API Credentials',
  },
];

export const DEFAULT_BOOKMARKS: OmniaBookmark[] = [
  {
    id: 'bm-mit-ocw',
    title: 'MIT OpenCourseWare — Linear Algebra',
    url: 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/',
    folder: 'Mathematics',
    tags: ['algebra', 'lectures', 'mit'],
    credibility: 'academic',
    readingList: true,
    completed: false,
    trailOrder: 1,
    notes: 'Focus on Lectures 1–10 for eigenvalues and orthogonality.',
    createdAt: '2026-01-10T09:00:00Z',
  },
  {
    id: 'bm-feynman',
    title: 'The Feynman Lectures on Physics',
    url: 'https://www.feynmanlectures.caltech.edu/',
    folder: 'Physics',
    tags: ['mechanics', 'electromagnetism'],
    credibility: 'verified',
    readingList: true,
    completed: false,
    trailOrder: 2,
    notes: 'Volume I Chapters 11–18 cover rotational dynamics and conservation laws.',
    createdAt: '2026-01-11T10:00:00Z',
  },
  {
    id: 'bm-mdn',
    title: 'MDN Web Docs — JavaScript & Web APIs',
    url: 'https://developer.mozilla.org/',
    folder: 'Computer Science',
    tags: ['web', 'reference'],
    credibility: 'verified',
    readingList: false,
    completed: true,
    trailOrder: 3,
    notes: 'Primary specification reference for Canvas, AudioContext, and IndexedDB.',
    createdAt: '2026-01-12T12:00:00Z',
  },
];

export const DEFAULT_KNOWLEDGE_NODES: OmniaKnowledgeNode[] = [
  { id: 'kn-calc', label: 'Calculus & Derivatives', category: 'Mathematics', x: 140, y: 120, notes: 'Rates of change, tangent slopes, optimization.' },
  { id: 'kn-linear', label: 'Linear Algebra', category: 'Mathematics', x: 140, y: 270, notes: 'Matrices, eigenvectors, vector spaces.' },
  { id: 'kn-mech', label: 'Classical Mechanics', category: 'Physics', x: 370, y: 110, notes: 'Newtonian force laws, work-energy theorem, pendulums.' },
  { id: 'kn-em', label: 'Electromagnetism', category: 'Physics', x: 390, y: 270, notes: 'Maxwell equations, circuits, Ohm & Kirchhoff laws.' },
  { id: 'kn-ml', label: 'Gradient Optimization', category: 'Computer Science', x: 610, y: 190, notes: 'Jacobians, backpropagation, convex descent.' },
];

export const DEFAULT_KNOWLEDGE_EDGES: OmniaKnowledgeEdge[] = [
  { id: 'ke-1', from: 'kn-calc', to: 'kn-mech', label: 'models velocity & acceleration' },
  { id: 'ke-2', from: 'kn-calc', to: 'kn-ml', label: 'gradients & chain rule' },
  { id: 'ke-3', from: 'kn-linear', to: 'kn-ml', label: 'tensor projections' },
  { id: 'ke-4', from: 'kn-mech', to: 'kn-em', label: 'conservation principles' },
];

export const DEFAULT_WHITEBOARD_ITEMS: OmniaWhiteboardItem[] = [
  { id: 'wb-1', kind: 'sticky', x: 60, y: 60, w: 190, h: 120, text: 'Exam Synthesis\n1. Active recall first\n2. Log misses\n3. Re-test in 48h', color: '#fef08a' },
  { id: 'wb-2', kind: 'rect', x: 320, y: 80, w: 180, h: 90, text: 'Core Concept Map', color: '#bfdbfe' },
  { id: 'wb-3', kind: 'diamond', x: 560, y: 75, w: 150, h: 100, text: 'Mastered?', color: '#bbf7d0' },
];

export const DEFAULT_WHITEBOARD_CONNECTORS: OmniaWhiteboardConnector[] = [
  { id: 'wbc-1', fromId: 'wb-1', toId: 'wb-2', label: 'organizes' },
  { id: 'wbc-2', fromId: 'wb-2', toId: 'wb-3', label: 'verify' },
];

export const DEFAULT_DB_TABLES: OmniaDatabaseTable[] = [
  {
    id: 'db-exams-tracker',
    name: 'Topic Mastery Matrix',
    columns: [
      { id: 'topic', name: 'Topic', type: 'text' },
      { id: 'subject', name: 'Subject', type: 'select', options: ['Mathematics', 'Physics', 'Chemistry', 'Computer Science'] },
      { id: 'confidence', name: 'Confidence %', type: 'number' },
      { id: 'revised', name: 'Revised', type: 'checkbox' },
    ],
    rows: [
      { id: 'row-1', cells: { topic: 'Integration by Parts', subject: 'Mathematics', confidence: 85, revised: true } },
      { id: 'row-2', cells: { topic: 'Rotational Inertia', subject: 'Physics', confidence: 72, revised: false } },
      { id: 'row-3', cells: { topic: 'Reaction Kinetics', subject: 'Chemistry', confidence: 90, revised: true } },
      { id: 'row-4', cells: { topic: 'Dynamic Programming', subject: 'Computer Science', confidence: 78, revised: false } },
    ],
  },
];

export const DEFAULT_SNIPPETS: OmniaSnippet[] = [
  {
    id: 'snip-dp',
    title: '0/1 Knapsack (1D DP)',
    language: 'TypeScript',
    code: `function knapsack(weights: number[], values: number[], cap: number): number {\n  const dp = new Array(cap + 1).fill(0);\n  for (let i = 0; i < weights.length; i++) {\n    for (let w = cap; w >= weights[i]; w--) {\n      dp[w] = Math.max(dp[w], dp[w - weights[i]] + values[i]);\n    }\n  }\n  return dp[cap];\n}`,
    notes: 'Time O(N * W), Space O(W). Iterate capacity backwards to avoid reusing items.',
  },
  {
    id: 'snip-euler',
    title: 'RK4 Differential Step',
    language: 'Python',
    code: `def rk4_step(f, t, y, h):\n    k1 = f(t, y)\n    k2 = f(t + h/2, y + h*k1/2)\n    k3 = f(t + h/2, y + h*k2/2)\n    k4 = f(t + h, y + h*k3)\n    return y + (h/6)*(k1 + 2*k2 + 2*k3 + k4)`,
    notes: 'Fourth-order Runge-Kutta integrator for orbital & pendulum ODEs.',
  },
];

export const DEFAULT_GLOSSARY: OmniaGlossaryItem[] = [
  {
    id: 'gl-eigen',
    term: 'Eigenvalue (λ)',
    subject: 'Linear Algebra',
    definition: 'A scalar factor by which a linear transformation stretches or flips an eigenvector without changing its span.',
    example: 'Av = λv for non-zero vector v.',
  },
  {
    id: 'gl-entropy',
    term: 'Shannon Entropy',
    subject: 'Information Theory',
    definition: 'Expected information content or uncertainty of a discrete random variable.',
    example: 'H(X) = −Σ p(x) log₂ p(x) bits.',
  },
  {
    id: 'gl-enthalpy',
    term: 'Enthalpy (H)',
    subject: 'Chemistry',
    definition: 'Total heat content of a thermodynamic system at constant pressure: H = U + PV.',
    example: 'Negative ΔH indicates an exothermic reaction.',
  },
];

export const DEFAULT_AUTOMATIONS: AutomationRule[] = [
  {
    id: 'auto-pomodoro-xp',
    name: 'Focus Session XP & Reminder',
    description: 'Awards bonus XP and logs an achievement alert whenever a focus block finishes.',
    enabled: true,
    requiresApproval: false,
    trigger: 'pomodoro-completed',
    conditionSubject: 'all',
    action: 'award-xp',
    actionPayload: '25',
    runCount: 0,
  },
  {
    id: 'auto-mistake-revision',
    name: 'Auto-Schedule Mistake Re-Test',
    description: 'Creates a follow-up revision task whenever you log a new mistake.',
    enabled: false,
    requiresApproval: true,
    trigger: 'mistake-logged',
    conditionSubject: 'all',
    action: 'create-revision-task',
    actionPayload: 'Re-solve logged problem after 48 hours',
    runCount: 0,
  },
  {
    id: 'auto-checkin-shield',
    name: 'Deep Work Shield Activation',
    description: 'Enables Focus Blocker strict lock window when triggered manually.',
    enabled: true,
    requiresApproval: false,
    trigger: 'manual',
    conditionSubject: 'all',
    action: 'enable-focus-shield',
    actionPayload: '25',
    runCount: 0,
  },
];

export const DEFAULT_REWARDS: OmniaReward[] = [
  { id: 'rw-coffee', title: 'Artisan Coffee / Matcha Break', costXp: 150, redeemedCount: 0, category: 'Break' },
  { id: 'rw-episode', title: 'Guilt-Free Episode / Gaming Hour', costXp: 350, redeemedCount: 0, category: 'Leisure' },
  { id: 'rw-book', title: 'Buy a New Book or Stationery', costXp: 800, redeemedCount: 0, category: 'Milestone' },
];

export const DEFAULT_CHALLENGES: OmniaChallenge[] = [
  { id: 'ch-daily-focus', title: 'Complete 2 Focus Sessions Today', period: 'daily', target: 2, current: 0, xpReward: 60, completed: false },
  { id: 'ch-weekly-tasks', title: 'Close 5 Study Tasks This Week', period: 'weekly', target: 5, current: 0, xpReward: 150, completed: false },
  { id: 'ch-monthly-mistakes', title: 'Master 3 Mistakes This Month', period: 'monthly', target: 3, current: 0, xpReward: 300, completed: false },
];

export const DEFAULT_CUSTOM_WIDGETS: OmniaCustomWidget[] = [
  { id: 'cw-exam-pulse', title: 'Next Target Milestone', kind: 'countdown', configJson: '{"label":"Final Exam Readiness","days":14}', visible: true },
  { id: 'cw-quote', title: 'Daily Axiom', kind: 'quote', configJson: '{"text":"Clarity precedes mastery."}', visible: true },
];

export const DEFAULT_WISHLIST: OmniaWishlistItem[] = [
  { id: 'wl-spaced', title: 'Built-in SM-2 Spaced Repetition Flashcards', votes: 14, voted: false, status: 'In Review' },
  { id: 'wl-latex', title: 'LaTeX Equation Preview in Notes', votes: 22, voted: false, status: 'Planned' },
  { id: 'wl-multi-audio', title: 'Custom Audio Stems Import', votes: 9, voted: false, status: 'Planned' },
];

export const DEFAULT_SHORTCUTS: Record<string, string> = {
  'command-palette': 'Mod+K',
  'app-launcher': 'Mod+Shift+L',
  'control-centre': 'Mod+Shift+C',
  'split-screen': 'Mod+Shift+S',
  'toggle-pip': 'Mod+Shift+P',
  'reading-mode': 'Mod+Shift+R',
};

export interface AppLauncherItem {
  id: string;
  label: string;
  description: string;
  nav: NavSection;
  category: 'Core' | 'OMNIA Studio & Tools' | 'Labs & Knowledge' | 'Personal Universe' | 'Account & System';
  keywords: string[];
}

export const OMNIA_APP_LAUNCHER: AppLauncherItem[] = [
  { id: 'app-home', label: 'Command Home', description: 'Daily schedule, widgets, clock & active session', nav: 'home', category: 'Core', keywords: ['dashboard', 'overview'] },
  { id: 'app-cal', label: 'Study Calendar', description: 'Multi-view academic & personal schedule grid', nav: 'calendar', category: 'Core', keywords: ['events', 'dates'] },
  { id: 'app-planner', label: 'Intelligent Study Planner', description: 'Auto-generate balanced subject sessions', nav: 'study-planner', category: 'Core', keywords: ['schedule', 'plan'] },
  { id: 'app-tasks', label: 'Tasks & Kanban', description: 'Track homework, revisions & priorities', nav: 'tasks', category: 'Core', keywords: ['todo', 'assignments'] },
  { id: 'app-notes', label: 'Notes & PDF Annotator', description: 'Write notes, attach PDFs & sketch annotations', nav: 'notes', category: 'Core', keywords: ['pdf', 'markdown'] },
  { id: 'app-mistakes', label: 'Mistake Notebook', description: 'Log errors, root causes & mastery status', nav: 'mistakes', category: 'Core', keywords: ['errors', 'review'] },
  { id: 'app-studio', label: 'Personalisation Studio', description: 'Themes, wallpapers, glass, fonts, motion & accessibility', nav: 'studio', category: 'OMNIA Studio & Tools', keywords: ['theme', 'wallpaper', 'font', 'glass', 'accessibility'] },
  { id: 'app-utilities', label: 'Productivity Utilities', description: 'Graphing calc, solver, converters, QR, PDF, Periodic Table', nav: 'utilities', category: 'OMNIA Studio & Tools', keywords: ['calculator', 'graph', 'qr', 'periodic table', 'citation', 'diff'] },
  { id: 'app-knowledge', label: 'Knowledge & Whiteboard', description: 'Concept graph, infinite whiteboard, DB tables & bookmarks', nav: 'knowledge', category: 'Labs & Knowledge', keywords: ['mindmap', 'whiteboard', 'database', 'bookmarks'] },
  { id: 'app-labs', label: 'Interactive Learning Labs', description: 'Physics, circuits, 3D molecules, solar system & brain training', nav: 'labs', category: 'Labs & Knowledge', keywords: ['physics', 'circuit', 'molecule', 'solar system', 'timeline', 'puzzle'] },
  { id: 'app-automation', label: 'Personal Automation', description: 'Trigger-action rules, dry-runs & execution logs', nav: 'automation', category: 'OMNIA Studio & Tools', keywords: ['rules', 'triggers', 'workflow'] },
  { id: 'app-files', label: 'File & Media Centre', description: 'Unified file vault, duplicates, tags & storage analytics', nav: 'files', category: 'OMNIA Studio & Tools', keywords: ['uploads', 'vault', 'storage', 'pdf'] },
  { id: 'app-diary', label: 'Digital Diary', description: 'Private multi-book journal, prompts, drawing pad & encrypted cloud backup', nav: 'diary', category: 'Personal Universe', keywords: ['journal', 'diary', 'writing', 'private'] },
  { id: 'app-memories', label: 'Digital Memory Library', description: 'Photo/video albums, on-this-day flashbacks & duplicate detector', nav: 'memories', category: 'Personal Universe', keywords: ['photos', 'videos', 'albums', 'memories'] },
  { id: 'app-scrapbook', label: 'Digital Scrapbook Studio', description: 'Freeform stickers, washi tape, polaroids & PNG page export', nav: 'scrapbook', category: 'Personal Universe', keywords: ['collage', 'polaroid', 'stickers'] },
  { id: 'app-organiser', label: 'Personal Life Organiser', description: 'Appointments, birthdays, checklists, contacts & warranties', nav: 'life-organiser', category: 'Personal Universe', keywords: ['birthdays', 'subscriptions', 'warranties', 'contacts'] },
  { id: 'app-wishlist', label: 'Wishlist & Collections', description: 'Books, tech, creators, gifts & personal saved collections', nav: 'wishlist', category: 'Personal Universe', keywords: ['wishlist', 'books', 'gifts', 'recommendations'] },
  { id: 'app-travel', label: 'Travel Memory & Trip Journal', description: 'Interactive world map, itineraries, packing & trip expenses', nav: 'travel', category: 'Personal Universe', keywords: ['travel', 'map', 'trips', 'itinerary'] },
  { id: 'app-media-lib', label: 'Personal Media Library', description: 'Videos, podcasts, watchlists & timestamp-synced notes', nav: 'media-library', category: 'Personal Universe', keywords: ['video', 'podcast', 'timestamps', 'watchlist'] },
  { id: 'app-reading', label: 'Digital Reading Room', description: 'TXT/MD/PDF reader, highlights, chapter notes & quotes', nav: 'reading-room', category: 'Personal Universe', keywords: ['books', 'ebook', 'pdf', 'highlights'] },
  { id: 'app-milestones', label: 'Goals & Life Milestones', description: 'Bucket list, long-term dreams & milestone celebrations', nav: 'milestones', category: 'Personal Universe', keywords: ['bucket list', 'goals', 'dreams'] },
  { id: 'app-life-timeline', label: 'Personal Life Timeline', description: 'Year-by-year biography, certificates & achievements', nav: 'life-timeline', category: 'Personal Universe', keywords: ['biography', 'certificates', 'timeline'] },
  { id: 'app-pet', label: 'Digital Pet & Garden', description: 'Study companion, accessories & botanical greenhouse', nav: 'pet-corner', category: 'Personal Universe', keywords: ['pet', 'companion', 'plants'] },
  { id: 'app-creative', label: 'Personal Creative Studio', description: 'Sketch canvas, gradient wallpapers, palettes & gallery', nav: 'creative-studio', category: 'Personal Universe', keywords: ['paint', 'draw', 'palette', 'wallpaper'] },
  { id: 'app-vault', label: 'Private Document Vault', description: 'AES-GCM-256 encrypted local safe & auto-lock', nav: 'vault', category: 'Personal Universe', keywords: ['encrypted', 'safe', 'aes', 'passphrase'] },
  { id: 'app-curiosity', label: 'Daily Curiosity', description: 'Daily facts, random country explorer & saved wonders', nav: 'curiosity', category: 'Personal Universe', keywords: ['facts', 'country', 'vocabulary'] },
  { id: 'app-celebrations', label: 'Event & Celebration Studio', description: 'Invitations, greeting cards, guests & party checklists', nav: 'celebrations', category: 'Personal Universe', keywords: ['party', 'birthday', 'invitation'] },
  { id: 'app-routines', label: 'Personal Habits & Routines', description: 'Step timers, streaks, rest-day rules & consistency', nav: 'routines', category: 'Personal Universe', keywords: ['morning', 'evening', 'routine', 'streak'] },
  { id: 'app-virtual-room', label: 'Virtual 3D Study Room', description: 'Interactive Three.js 3D sanctuary & 2D cozy alternative', nav: 'virtual-room', category: 'Personal Universe', keywords: ['3d', 'room', 'threejs', 'lamp'] },
  { id: 'app-reflection', label: 'Reflection & Future Letters', description: 'Gratitude logs, principles & date-locked capsule letters', nav: 'reflection', category: 'Personal Universe', keywords: ['gratitude', 'future self', 'letters'] },
  { id: 'app-mini-apps', label: 'Custom Mini-Apps', description: 'User-built trackers, forms & safe formula calculators', nav: 'mini-apps', category: 'Personal Universe', keywords: ['calculator', 'tracker', 'mini-app'] },
  { id: 'app-archive', label: 'Personal Digital Archive', description: 'Master lifelong index, storage quota & SHA-256 backup', nav: 'archive', category: 'Personal Universe', keywords: ['backup', 'checksum', 'archive'] },
  { id: 'app-profile', label: 'Profile, XP & Rewards', description: 'Digital identity card, levels, badges & custom rewards', nav: 'profile', category: 'Account & System', keywords: ['xp', 'badges', 'rewards', 'security'] },
  { id: 'app-integrations', label: 'Ecosystem Integrations', description: 'Live connections, study embeds & .ICS / Obsidian / Anki export', nav: 'integrations', category: 'Account & System', keywords: ['spotify', 'firebase', 'desmos', 'anki', 'ics'] },
  { id: 'app-lab', label: 'Experimental Features Lab', description: 'Opt-in UI experiments, custom CSS & spatial controls', nav: 'lab', category: 'Account & System', keywords: ['experiments', 'css', 'tilt', 'spotlight'] },
  { id: 'app-developer', label: 'Developer & Diagnostics', description: 'Feature flags, shortcuts, storage inspector & changelog', nav: 'developer', category: 'Account & System', keywords: ['diagnostics', 'shortcuts', 'flags', 'changelog'] },
];
