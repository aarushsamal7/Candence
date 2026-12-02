import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeReadingStats,
  computeRoutineConsistencyPct,
  computeRoutineStreak,
  computeTravelStats,
  computeUpcomingReminders,
  detectDuplicateMemories,
  findOnThisDayMemories,
  findThisMonthLastYearMemories,
} from './omniaUniverse.ts';
import type {
  LifeOccasion,
  MemoryItem,
  PersonalRoutine,
  ReadingBook,
  TravelTrip,
  WarrantyPurchaseRecord,
} from '../types/omniaUniverse.ts';

const sampleMemories: MemoryItem[] = [
  {
    id: 'm1',
    albumId: 'a1',
    title: 'Mountain Sunrise',
    caption: 'Early climb',
    description: '',
    mediaType: 'image',
    mimeType: 'image/jpeg',
    sizeBytes: 2048,
    signatureHash: 'sig-abc',
    date: '2025-12-01',
    people: ['Aarush'],
    tags: ['nature'],
    location: 'Shimla',
    favorite: true,
    annotationText: '',
  },
  {
    id: 'm2',
    albumId: 'a1',
    title: 'Mountain Sunrise Copy',
    caption: 'Duplicate test',
    description: '',
    mediaType: 'image',
    mimeType: 'image/jpeg',
    sizeBytes: 2048,
    signatureHash: 'sig-abc',
    date: '2026-12-01',
    people: [],
    tags: [],
    location: '',
    favorite: false,
    annotationText: '',
  },
  {
    id: 'm3',
    albumId: 'a2',
    title: 'Science Fair Award',
    caption: '',
    description: '',
    mediaType: 'image',
    mimeType: 'image/png',
    sizeBytes: 4096,
    signatureHash: 'sig-def',
    date: '2025-12-18',
    people: [],
    tags: [],
    location: '',
    favorite: false,
    annotationText: '',
  },
];

test('findOnThisDayMemories and findThisMonthLastYearMemories match accurately', () => {
  const onDay = findOnThisDayMemories(sampleMemories, '2026-12-01');
  assert.equal(onDay.length, 1);
  assert.equal(onDay[0].id, 'm1');

  const lastYearMonth = findThisMonthLastYearMemories(sampleMemories, '2026-12-01');
  assert.equal(lastYearMonth.length, 2);
});

test('detectDuplicateMemories groups identical media signatures', () => {
  const dupes = detectDuplicateMemories(sampleMemories);
  assert.equal(dupes.length, 1);
  assert.equal(dupes[0].items.length, 2);
});

test('computeUpcomingReminders returns sorted birthdays, document expiries & return deadlines', () => {
  const occasions: LifeOccasion[] = [
    { id: 'o1', title: 'Mom Birthday', kind: 'Birthday', date: '1980-12-10', annualRecurring: true, person: 'Mom', notes: '' },
    { id: 'o2', title: 'Passport Renewal', kind: 'Document Expiry', date: '2026-12-20', annualRecurring: false, person: 'Self', notes: '' },
  ];
  const warranties: WarrantyPurchaseRecord[] = [
    { id: 'w1', item: 'Monitor', store: 'TechShop', purchaseDate: '2026-11-25', price: 320, warrantyUntil: '2027-11-25', returnBy: '2026-12-05', notes: '' },
  ];

  const reminders = computeUpcomingReminders(occasions, warranties, '2026-12-01', 30);
  assert.equal(reminders.length, 3);
  assert.equal(reminders[0].daysUntil, 4); // return deadline Dec 5
  assert.equal(reminders[1].daysUntil, 9); // birthday Dec 10
  assert.equal(reminders[2].daysUntil, 19); // passport Dec 20
});

test('computeTravelStats counts countries, cities, days and expenses excluding wishlist', () => {
  const trips: TravelTrip[] = [
    {
      id: 't1',
      title: 'Kyoto Autumn',
      country: 'Japan',
      city: 'Kyoto',
      startDate: '2026-10-01',
      endDate: '2026-10-05',
      lat: 35,
      lon: 135,
      isWishlistDestination: false,
      isPrivate: false,
      coverEmojiOrColor: '#0ea5e9',
      journalNotes: '',
      itinerary: [],
      packingList: [],
      reservations: [],
      expenses: [{ id: 'e1', title: 'Rail Pass', amount: 210, category: 'Transit' }],
      mediaNames: [],
    },
    {
      id: 't2',
      title: 'Reykjavik Dream',
      country: 'Iceland',
      city: 'Reykjavik',
      startDate: '2027-07-01',
      endDate: '2027-07-07',
      lat: 64,
      lon: -21,
      isWishlistDestination: true,
      isPrivate: false,
      coverEmojiOrColor: '#6366f1',
      journalNotes: '',
      itinerary: [],
      packingList: [],
      reservations: [],
      expenses: [],
      mediaNames: [],
    },
  ];

  const stats = computeTravelStats(trips);
  assert.equal(stats.visitedTripsCount, 1);
  assert.equal(stats.wishlistCount, 1);
  assert.equal(stats.countriesCount, 1);
  assert.equal(stats.totalDaysTraveled, 5);
  assert.equal(stats.totalExpenses, 210);
});

test('computeRoutineStreak and consistency score handle rest days properly', () => {
  const routine: PersonalRoutine = {
    id: 'r1',
    title: 'Morning Launch',
    kind: 'Morning',
    reminderTime: '07:00',
    restWeekdays: [0], // Sunday rest
    steps: [{ id: 's1', title: 'Hydrate', minutes: 2 }],
    completionsByDate: {
      '2026-12-01': ['s1'], // Tue
      '2026-11-30': ['s1'], // Mon
      // 2026-11-29 is Sun (rest day)
      '2026-11-28': ['s1'], // Sat
    },
    notes: '',
  };

  assert.equal(computeRoutineStreak(routine, '2026-12-01'), 3);
  const pct = computeRoutineConsistencyPct(routine, '2026-12-01', 4);
  assert.equal(pct, 100);
});

test('computeReadingStats summarizes books, completed count, pages read, and highlights', () => {
  const books: ReadingBook[] = [
    {
      id: 'b1',
      title: 'Book One',
      author: 'Author A',
      category: 'Science',
      coverColor: '#2563eb',
      totalPages: 200,
      currentPage: 200,
      bookmarks: [50],
      highlights: [{ id: 'h1', page: 10, passage: 'Key theorem', note: '', color: '#fde047' }],
      chapterNotes: [],
      quotes: [],
      review: '',
      rating: 5,
      textContent: '...',
    },
    {
      id: 'b2',
      title: 'Book Two',
      author: 'Author B',
      category: 'History',
      coverColor: '#10b981',
      totalPages: 100,
      currentPage: 50,
      bookmarks: [],
      highlights: [],
      chapterNotes: [],
      quotes: [],
      review: '',
      rating: 4,
      textContent: '...',
    },
  ];
  const stats = computeReadingStats(books);
  assert.equal(stats.totalBooks, 2);
  assert.equal(stats.completedBooks, 1);
  assert.equal(stats.totalPagesRead, 250);
  assert.equal(stats.averageProgressPct, 75);
  assert.equal(stats.totalHighlights, 1);
});
