import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectConflicts,
  expandRecurringEvents,
  exportEventsToICS,
  findFreeSlots,
  getMonthGrid,
  getWeekDates,
  parseICSImport,
} from './calendarMath';
import { StudyEvent } from '../types';

const makeEvent = (partial: Partial<StudyEvent>): StudyEvent => ({
  id: partial.id ?? 'ev-1',
  title: partial.title ?? 'Study',
  description: '',
  category: partial.category ?? 'mathematics',
  calendarScope: partial.calendarScope ?? 'academic',
  date: partial.date ?? '2026-11-30',
  startTime: partial.startTime ?? '09:00',
  endTime: partial.endTime ?? '10:00',
  priority: 'medium',
  recurrence: partial.recurrence ?? 'none',
  reminderMinutes: 10,
  completed: partial.completed ?? false,
  location: '',
  link: '',
  notes: '',
  subtasks: [],
  attachments: [],
  createdAt: '2026-11-30T00:00:00.000Z',
  ...partial,
});

test('getWeekDates respects Monday vs Sunday week start', () => {
  const monStart = getWeekDates('2026-12-02', 1); // Wednesday
  assert.equal(monStart[0], '2026-11-30');
  assert.equal(monStart[6], '2026-12-06');

  const sunStart = getWeekDates('2026-12-02', 0);
  assert.equal(sunStart[0], '2026-11-29');
  assert.equal(sunStart[6], '2026-12-05');
});

test('getMonthGrid returns 42 day keys', () => {
  const grid = getMonthGrid(2026, 10, 1); // Nov 2026
  assert.equal(grid.length, 42);
  assert.ok(grid.includes('2026-11-01'));
  assert.ok(grid.includes('2026-11-30'));
});

test('detectConflicts flags overlapping intervals on same date', () => {
  const a = makeEvent({ id: 'a', date: '2026-11-30', startTime: '09:00', endTime: '10:30' });
  const b = makeEvent({ id: 'b', date: '2026-11-30', startTime: '10:00', endTime: '11:00' });
  const c = makeEvent({ id: 'c', date: '2026-11-30', startTime: '11:00', endTime: '12:00' });

  const conflicts = detectConflicts([a, b, c]);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].overlapMinutes, 30);
});

test('findFreeSlots finds gaps accurately around scheduled events', () => {
  const ev1 = makeEvent({ startTime: '08:00', endTime: '09:30' });
  const ev2 = makeEvent({ id: 'ev-2', startTime: '11:00', endTime: '12:00' });
  const slots = findFreeSlots([ev1, ev2], '07:00', '14:00', 30);

  assert.equal(slots.length, 3);
  assert.deepEqual(slots[0], { startTime: '07:00', endTime: '08:00', durationMinutes: 60 });
  assert.deepEqual(slots[1], { startTime: '09:30', endTime: '11:00', durationMinutes: 90 });
  assert.deepEqual(slots[2], { startTime: '12:00', endTime: '14:00', durationMinutes: 120 });
});

test('expandRecurringEvents generates weekly instances inside range', () => {
  const weekly = makeEvent({ id: 'w1', date: '2026-11-30', recurrence: 'weekly' });
  const instances = expandRecurringEvents([weekly], '2026-11-30', '2026-12-21');
  assert.equal(instances.length, 4);
  assert.deepEqual(
    instances.map((i) => i.date),
    ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21']
  );
});

test('ICS export and import round-trip preserves summary, date, and times', () => {
  const ev = makeEvent({
    id: 'ics-1',
    title: 'Organic Chemistry Lecture',
    date: '2026-12-03',
    startTime: '14:00',
    endTime: '15:30',
    location: 'Room 302',
  });
  const ics = exportEventsToICS([ev]);
  const parsed = parseICSImport(ics);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].title, 'Organic Chemistry Lecture');
  assert.equal(parsed[0].date, '2026-12-03');
  assert.equal(parsed[0].startTime, '14:00');
  assert.equal(parsed[0].endTime, '15:30');
  assert.equal(parsed[0].location, 'Room 302');
});
