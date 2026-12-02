import { CategoryId, MistakeEntry, MistakeErrorType, MistakeStatus, StudyEvent } from '../types';

export interface MistakeStats {
  total: number;
  needsReview: number;
  practiced: number;
  mastered: number;
  weakestSubject: CategoryId | null;
}

export function filterMistakes(
  mistakes: MistakeEntry[],
  opts: {
    subject?: CategoryId | 'all';
    status?: MistakeStatus | 'all';
    errorType?: MistakeErrorType | 'all';
    query?: string;
  }
): MistakeEntry[] {
  const q = (opts.query ?? '').trim().toLowerCase();
  return mistakes.filter((m) => {
    if (opts.subject && opts.subject !== 'all' && m.subject !== opts.subject) return false;
    if (opts.status && opts.status !== 'all' && m.status !== opts.status) return false;
    if (opts.errorType && opts.errorType !== 'all' && m.errorType !== opts.errorType) return false;
    if (q) {
      const hay = `${m.title} ${m.chapter} ${m.source} ${m.whatWentWrong} ${m.correctTakeaway}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function computeMistakeStats(mistakes: MistakeEntry[]): MistakeStats {
  let needsReview = 0;
  let practiced = 0;
  let mastered = 0;
  const openBySubject: Record<string, number> = {};

  for (const m of mistakes) {
    if (m.status === 'needs-review') {
      needsReview++;
      openBySubject[m.subject] = (openBySubject[m.subject] ?? 0) + 2;
    } else if (m.status === 'practiced') {
      practiced++;
      openBySubject[m.subject] = (openBySubject[m.subject] ?? 0) + 1;
    } else {
      mastered++;
    }
  }

  let weakestSubject: CategoryId | null = null;
  let maxWeight = 0;
  for (const [subj, weight] of Object.entries(openBySubject)) {
    if (weight > maxWeight) {
      maxWeight = weight;
      weakestSubject = subj as CategoryId;
    }
  }

  return {
    total: mistakes.length,
    needsReview,
    practiced,
    mastered,
    weakestSubject,
  };
}

export function buildRevisionEventFromMistake(
  mistake: MistakeEntry,
  dateKey: string
): Partial<StudyEvent> {
  return {
    title: `Mistake Review: ${mistake.title}`,
    description: `Source: ${mistake.source || 'Practice'} · Chapter: ${mistake.chapter || 'General'}\nFix: ${mistake.correctTakeaway}`,
    category: mistake.subject,
    calendarScope: 'academic',
    date: dateKey,
    startTime: '17:00',
    endTime: '17:45',
    priority: mistake.status === 'needs-review' ? 'high' : 'medium',
    notes: mistake.whatWentWrong,
  };
}
