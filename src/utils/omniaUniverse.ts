import {
  LifeOccasion,
  MemoryItem,
  PersonalRoutine,
  ReadingBook,
  TravelTrip,
  WarrantyPurchaseRecord,
} from '../types/omniaUniverse';
import { sha256Hex } from './omniaCrypto';

export interface UpcomingReminder {
  id: string;
  title: string;
  kind: string;
  date: string;
  daysUntil: number;
  detail: string;
}

export interface DuplicateGroup {
  signature: string;
  items: MemoryItem[];
}

export interface TravelStatistics {
  visitedTripsCount: number;
  wishlistCount: number;
  countriesCount: number;
  citiesCount: number;
  totalDaysTraveled: number;
  totalExpenses: number;
}

export interface ReadingStatistics {
  totalBooks: number;
  completedBooks: number;
  totalPagesRead: number;
  averageProgressPct: number;
  totalHighlights: number;
}

export interface VerifiedArchiveEnvelope {
  format: 'OMNIA_VERIFIED_ARCHIVE_V1';
  createdAt: string;
  sha256: string;
  payloadJson: string;
}

function parseDateUtc(dateStr: string): Date | null {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function findOnThisDayMemories(items: MemoryItem[], referenceDateStr: string): MemoryItem[] {
  const ref = parseDateUtc(referenceDateStr);
  if (!ref) return [];
  const mmdd = referenceDateStr.slice(5, 10);
  const refYear = referenceDateStr.slice(0, 4);
  return items.filter(
    (item) =>
      !item.deletedAt &&
      item.date.length >= 10 &&
      item.date.slice(5, 10) === mmdd &&
      item.date.slice(0, 4) !== refYear
  );
}

export function findThisMonthLastYearMemories(items: MemoryItem[], referenceDateStr: string): MemoryItem[] {
  const ref = parseDateUtc(referenceDateStr);
  if (!ref) return [];
  const prevYear = String(ref.getUTCFullYear() - 1);
  const month = String(ref.getUTCMonth() + 1).padStart(2, '0');
  const prefix = `${prevYear}-${month}`;
  return items.filter((item) => !item.deletedAt && item.date.startsWith(prefix));
}

export function detectDuplicateMemories(items: MemoryItem[]): DuplicateGroup[] {
  const groups = new Map<string, MemoryItem[]>();
  for (const item of items) {
    if (item.deletedAt) continue;
    const sig = item.signatureHash || `${item.mimeType}:${item.sizeBytes}:${item.title.toLowerCase()}`;
    const list = groups.get(sig) ?? [];
    list.push(item);
    groups.set(sig, list);
  }
  const out: DuplicateGroup[] = [];
  for (const [signature, groupItems] of groups.entries()) {
    if (groupItems.length > 1) {
      out.push({ signature, items: groupItems });
    }
  }
  return out;
}

export function computeUpcomingReminders(
  occasions: LifeOccasion[],
  warranties: WarrantyPurchaseRecord[],
  todayDateStr: string,
  horizonDays = 45
): UpcomingReminder[] {
  const today = parseDateUtc(todayDateStr);
  if (!today) return [];
  const msPerDay = 86_400_000;
  const reminders: UpcomingReminder[] = [];

  for (const occ of occasions) {
    const base = parseDateUtc(occ.date);
    if (!base) continue;
    let target = base;
    if (occ.annualRecurring) {
      const candidate = new Date(Date.UTC(today.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate()));
      if (candidate.getTime() < today.getTime()) {
        candidate.setUTCFullYear(today.getUTCFullYear() + 1);
      }
      target = candidate;
    }
    const diff = Math.round((target.getTime() - today.getTime()) / msPerDay);
    if (diff >= 0 && diff <= horizonDays) {
      reminders.push({
        id: `occ-${occ.id}`,
        title: occ.title,
        kind: occ.kind,
        date: target.toISOString().slice(0, 10),
        daysUntil: diff,
        detail: occ.person ? `For ${occ.person}` : occ.notes || occ.kind,
      });
    }
  }

  for (const w of warranties) {
    for (const [kind, rawDate] of [
      ['Return Deadline', w.returnBy],
      ['Warranty Expiry', w.warrantyUntil],
    ] as const) {
      if (!rawDate) continue;
      const d = parseDateUtc(rawDate);
      if (!d) continue;
      const diff = Math.round((d.getTime() - today.getTime()) / msPerDay);
      if (diff >= 0 && diff <= horizonDays) {
        reminders.push({
          id: `war-${w.id}-${kind}`,
          title: `${w.item} (${kind})`,
          kind,
          date: rawDate,
          daysUntil: diff,
          detail: `${w.store} · Purchased ${w.purchaseDate}`,
        });
      }
    }
  }

  return reminders.sort((a, b) => a.daysUntil - b.daysUntil);
}

export function computeTravelStats(trips: TravelTrip[]): TravelStatistics {
  const visited = trips.filter((t) => !t.isWishlistDestination);
  const wishlistCount = trips.filter((t) => t.isWishlistDestination).length;
  const countries = new Set(visited.map((t) => t.country.trim().toLowerCase()).filter(Boolean));
  const cities = new Set(visited.map((t) => t.city.trim().toLowerCase()).filter(Boolean));
  let totalDaysTraveled = 0;
  let totalExpenses = 0;

  for (const trip of visited) {
    const start = parseDateUtc(trip.startDate);
    const end = parseDateUtc(trip.endDate);
    if (start && end && end >= start) {
      totalDaysTraveled += Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
    }
    for (const exp of trip.expenses) {
      totalExpenses += Number(exp.amount) || 0;
    }
  }

  return {
    visitedTripsCount: visited.length,
    wishlistCount,
    countriesCount: countries.size,
    citiesCount: cities.size,
    totalDaysTraveled,
    totalExpenses: Math.round(totalExpenses * 100) / 100,
  };
}

export function isRoutineDayCompleted(routine: PersonalRoutine, dateStr: string): boolean {
  if (routine.steps.length === 0) return false;
  const doneIds = routine.completionsByDate[dateStr] ?? [];
  return routine.steps.every((st) => doneIds.includes(st.id));
}

export function computeRoutineStreak(routine: PersonalRoutine, todayDateStr: string): number {
  const today = parseDateUtc(todayDateStr);
  if (!today) return 0;
  let streak = 0;
  for (let offset = 0; offset < 365; offset++) {
    const d = new Date(today.getTime() - offset * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const weekday = d.getUTCDay();
    if (isRoutineDayCompleted(routine, key)) {
      streak++;
    } else if (routine.restWeekdays.includes(weekday)) {
      continue;
    } else if (offset === 0) {
      // Allow today not finished yet when computing ongoing streak up to yesterday
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function computeRoutineConsistencyPct(
  routine: PersonalRoutine,
  todayDateStr: string,
  daysWindow = 14
): number {
  const today = parseDateUtc(todayDateStr);
  if (!today || daysWindow <= 0) return 0;
  let scheduled = 0;
  let completed = 0;
  for (let offset = 0; offset < daysWindow; offset++) {
    const d = new Date(today.getTime() - offset * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const weekday = d.getUTCDay();
    if (routine.restWeekdays.includes(weekday)) continue;
    scheduled++;
    if (isRoutineDayCompleted(routine, key)) completed++;
  }
  if (scheduled === 0) return 100;
  return Math.round((completed / scheduled) * 100);
}

export function computeReadingStats(books: ReadingBook[]): ReadingStatistics {
  if (books.length === 0) {
    return {
      totalBooks: 0,
      completedBooks: 0,
      totalPagesRead: 0,
      averageProgressPct: 0,
      totalHighlights: 0,
    };
  }
  let completedBooks = 0;
  let totalPagesRead = 0;
  let progressSum = 0;
  let totalHighlights = 0;

  for (const b of books) {
    const total = Math.max(1, b.totalPages);
    const cur = Math.min(total, Math.max(0, b.currentPage));
    const pct = Math.round((cur / total) * 100);
    if (pct >= 100) completedBooks++;
    totalPagesRead += cur;
    progressSum += pct;
    totalHighlights += b.highlights.length;
  }

  return {
    totalBooks: books.length,
    completedBooks,
    totalPagesRead,
    averageProgressPct: Math.round(progressSum / books.length),
    totalHighlights,
  };
}

export async function buildVerifiedArchiveManifest(payload: unknown): Promise<VerifiedArchiveEnvelope> {
  const payloadJson = JSON.stringify(payload);
  const sha256 = await sha256Hex(payloadJson);
  return {
    format: 'OMNIA_VERIFIED_ARCHIVE_V1',
    createdAt: new Date().toISOString(),
    sha256,
    payloadJson,
  };
}

export async function verifyArchiveManifestChecksum(envelopeJson: string): Promise<{
  valid: boolean;
  reason?: string;
  payload?: unknown;
}> {
  try {
    const parsed = JSON.parse(envelopeJson) as Partial<VerifiedArchiveEnvelope>;
    if (parsed.format !== 'OMNIA_VERIFIED_ARCHIVE_V1' || typeof parsed.payloadJson !== 'string' || typeof parsed.sha256 !== 'string') {
      return { valid: false, reason: 'Unrecognized archive envelope format.' };
    }
    const actualHash = await sha256Hex(parsed.payloadJson);
    if (actualHash !== parsed.sha256) {
      return { valid: false, reason: 'SHA-256 checksum mismatch — file may be corrupted or altered.' };
    }
    return { valid: true, payload: JSON.parse(parsed.payloadJson) };
  } catch {
    return { valid: false, reason: 'Invalid JSON syntax inside archive bundle.' };
  }
}
