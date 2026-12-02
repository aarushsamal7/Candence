import { StudyEvent } from '../types';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function getWeekDates(anchorDateKey: string, firstDayOfWeek: 0 | 1): string[] {
  const anchor = parseDateKey(anchorDateKey);
  const dow = anchor.getDay();
  const offset = (dow - firstDayOfWeek + 7) % 7;
  const start = new Date(anchor);
  start.setDate(anchor.getDate() - offset);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(start);
    cur.setDate(start.getDate() + i);
    days.push(toDateKey(cur));
  }
  return days;
}

export function getMonthGrid(year: number, monthIndex0: number, firstDayOfWeek: 0 | 1): string[] {
  const firstOfMonth = new Date(year, monthIndex0, 1);
  const dow = firstOfMonth.getDay();
  const lead = (dow - firstDayOfWeek + 7) % 7;
  const start = new Date(year, monthIndex0, 1 - lead);
  const cells: string[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    cells.push(toDateKey(d));
  }
  return cells;
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function formatTimeDisplay(hhmm: string, format: '12h' | '24h'): string {
  const mins = parseTimeToMinutes(hhmm);
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  if (format === '24h') return `${pad2(h)}:${pad2(m)}`;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad2(m)} ${period}`;
}

export interface ExpandedEventInstance extends StudyEvent {
  instanceId: string;
  sourceEventId: string;
  instanceDate: string;
}

export function expandRecurringEvents(
  events: StudyEvent[],
  rangeStartKey: string,
  rangeEndKey: string
): ExpandedEventInstance[] {
  const result: ExpandedEventInstance[] = [];
  const startMs = parseDateKey(rangeStartKey).getTime();
  const endMs = parseDateKey(rangeEndKey).getTime();

  for (const ev of events) {
    if (ev.recurrence === 'none') {
      if (ev.date >= rangeStartKey && ev.date <= rangeEndKey) {
        result.push({
          ...ev,
          instanceId: ev.id,
          sourceEventId: ev.id,
          instanceDate: ev.date,
        });
      }
      continue;
    }

    const evStart = parseDateKey(ev.date);
    const evEndLimit = ev.recurrenceEndDate
      ? Math.min(endMs, parseDateKey(ev.recurrenceEndDate).getTime())
      : endMs;

    if (evStart.getTime() > evEndLimit) continue;

    let cursor = new Date(Math.max(startMs, evStart.getTime()));
    let safety = 0;
    while (cursor.getTime() <= evEndLimit && safety < 400) {
      safety++;
      const curKey = toDateKey(cursor);
      let matches = false;

      if (ev.recurrence === 'daily') {
        matches = true;
      } else if (ev.recurrence === 'weekdays') {
        const dow = cursor.getDay();
        matches = dow >= 1 && dow <= 5;
      } else if (ev.recurrence === 'weekly') {
        matches = cursor.getDay() === evStart.getDay();
      } else if (ev.recurrence === 'monthly') {
        matches = cursor.getDate() === evStart.getDate();
      }

      if (matches) {
        result.push({
          ...ev,
          date: curKey,
          instanceId: `${ev.id}__${curKey}`,
          sourceEventId: ev.id,
          instanceDate: curKey,
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  return result.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
  });
}

export interface ConflictPair {
  date: string;
  eventAId: string;
  eventBId: string;
  overlapMinutes: number;
}

export function detectConflicts(instances: StudyEvent[]): ConflictPair[] {
  const byDate = new Map<string, StudyEvent[]>();
  for (const ev of instances) {
    const arr = byDate.get(ev.date) ?? [];
    arr.push(ev);
    byDate.set(ev.date, arr);
  }

  const conflicts: ConflictPair[] = [];
  for (const [date, list] of byDate.entries()) {
    const sorted = [...list].sort(
      (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
    );
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const aStart = parseTimeToMinutes(a.startTime);
      const aEnd = parseTimeToMinutes(a.endTime);
      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j];
        const bStart = parseTimeToMinutes(b.startTime);
        const bEnd = parseTimeToMinutes(b.endTime);
        if (bStart < aEnd) {
          const overlapMinutes = Math.min(aEnd, bEnd) - Math.max(aStart, bStart);
          if (overlapMinutes > 0) {
            conflicts.push({
              date,
              eventAId: a.id,
              eventBId: b.id,
              overlapMinutes,
            });
          }
        } else {
          break;
        }
      }
    }
  }
  return conflicts;
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  durationMinutes: number;
}

export function findFreeSlots(
  eventsOnDate: StudyEvent[],
  windowStartHHMM = '06:00',
  windowEndHHMM = '22:30',
  minDurationMinutes = 30
): TimeSlot[] {
  const winStart = parseTimeToMinutes(windowStartHHMM);
  const winEnd = parseTimeToMinutes(windowEndHHMM);
  const intervals = eventsOnDate
    .map((e) => ({
      start: Math.max(winStart, parseTimeToMinutes(e.startTime)),
      end: Math.min(winEnd, parseTimeToMinutes(e.endTime)),
    }))
    .filter((iv) => iv.end > iv.start)
    .sort((a, b) => a.start - b.start);

  const merged: Array<{ start: number; end: number }> = [];
  for (const iv of intervals) {
    const last = merged[merged.length - 1];
    if (!last || iv.start > last.end) {
      merged.push({ ...iv });
    } else {
      last.end = Math.max(last.end, iv.end);
    }
  }

  const free: TimeSlot[] = [];
  let cursor = winStart;
  for (const block of merged) {
    if (block.start - cursor >= minDurationMinutes) {
      free.push({
        startTime: formatMinutesToHHMM(cursor),
        endTime: formatMinutesToHHMM(block.start),
        durationMinutes: block.start - cursor,
      });
    }
    cursor = Math.max(cursor, block.end);
  }

  if (winEnd - cursor >= minDurationMinutes) {
    free.push({
      startTime: formatMinutesToHHMM(cursor),
      endTime: formatMinutesToHHMM(winEnd),
      durationMinutes: winEnd - cursor,
    });
  }

  return free;
}

export function calculateAvailableStudyMinutes(
  eventsOnDate: StudyEvent[],
  windowStartHHMM = '06:00',
  windowEndHHMM = '22:30'
): number {
  return findFreeSlots(eventsOnDate, windowStartHHMM, windowEndHHMM, 15).reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );
}

export function exportEventsToICS(events: StudyEvent[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cadence Study Calendar//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const ev of events) {
    const dateCompact = ev.date.replace(/-/g, '');
    const startCompact = ev.startTime.replace(':', '') + '00';
    const endCompact = ev.endTime.replace(':', '') + '00';
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.id}@cadence.study`);
    lines.push(`DTSTART:${dateCompact}T${startCompact}`);
    lines.push(`DTEND:${dateCompact}T${endCompact}`);
    lines.push(`SUMMARY:${ev.title.replace(/\n/g, ' ')}`);
    if (ev.description) lines.push(`DESCRIPTION:${ev.description.replace(/\n/g, '\\n')}`);
    if (ev.location) lines.push(`LOCATION:${ev.location.replace(/\n/g, ' ')}`);
    lines.push(`CATEGORIES:${ev.category}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function parseICSImport(icsText: string): Array<Partial<StudyEvent>> {
  const blocks = icsText.split('BEGIN:VEVENT').slice(1);
  const imported: Array<Partial<StudyEvent>> = [];

  for (const raw of blocks) {
    const endIdx = raw.indexOf('END:VEVENT');
    const block = endIdx >= 0 ? raw.slice(0, endIdx) : raw;
    const getProp = (name: string): string => {
      const regex = new RegExp(`^${name}(?:;[^:]*)?:(.*)$`, 'm');
      const m = block.match(regex);
      return m ? m[1].trim() : '';
    };

    const summary = getProp('SUMMARY');
    const dtStart = getProp('DTSTART');
    const dtEnd = getProp('DTEND');
    if (!summary || !dtStart) continue;

    const dateMatch = dtStart.match(/^(\d{4})(\d{2})(\d{2})T?(\d{2})?(\d{2})?/);
    if (!dateMatch) continue;
    const date = `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
    const startTime =
      dateMatch[4] && dateMatch[5] ? `${dateMatch[4]}:${dateMatch[5]}` : '09:00';

    let endTime = formatMinutesToHHMM(parseTimeToMinutes(startTime) + 60);
    const endMatch = dtEnd.match(/^(\d{4})(\d{2})(\d{2})T?(\d{2})?(\d{2})?/);
    if (endMatch && endMatch[4] && endMatch[5]) {
      endTime = `${endMatch[4]}:${endMatch[5]}`;
    }

    imported.push({
      title: summary,
      description: getProp('DESCRIPTION').replace(/\\n/g, '\n'),
      location: getProp('LOCATION'),
      date,
      startTime,
      endTime,
      category: 'other',
      calendarScope: 'academic',
      priority: 'medium',
      recurrence: 'none',
    });
  }

  return imported;
}
