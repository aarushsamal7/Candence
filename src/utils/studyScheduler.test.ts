import test from 'node:test';
import assert from 'node:assert/strict';
import { generateIntelligentSchedule, rescheduleMissedSession } from './studyScheduler';
import { detectConflicts } from './calendarMath';
import { StudyEvent, SubjectPlanInput } from '../types';

test('generateIntelligentSchedule creates conflict-free sessions with breaks', () => {
  const existing: StudyEvent[] = [
    {
      id: 'cls-1',
      title: 'School Physics Class',
      description: '',
      category: 'school-classes',
      calendarScope: 'academic',
      date: '2026-11-30',
      startTime: '09:00',
      endTime: '11:00',
      priority: 'high',
      recurrence: 'none',
      reminderMinutes: 10,
      completed: false,
      location: 'Hall A',
      link: '',
      notes: '',
      subtasks: [],
      attachments: [],
      createdAt: '2026-11-30T00:00:00Z',
    },
  ];

  const subjects: SubjectPlanInput[] = [
    {
      id: 'sub-math',
      category: 'mathematics',
      chapters: ['Differential Calculus', 'Linear Algebra'],
      targetHoursPerWeek: 6,
      examDate: '2026-12-10',
      priority: 'urgent',
      includeRevision: true,
      includePractice: true,
    },
    {
      id: 'sub-phys',
      category: 'physics',
      chapters: ['Quantum Mechanics', 'Electromagnetism'],
      targetHoursPerWeek: 4,
      examDate: '2026-12-15',
      priority: 'high',
      includeRevision: true,
      includePractice: false,
    },
  ];

  const result = generateIntelligentSchedule(subjects, existing, {
    startDate: '2026-11-30',
    daysCount: 5,
    dailyStartTime: '08:00',
    dailyEndTime: '20:00',
    sessionMinutes: 60,
    breakMinutes: 15,
    maxDailyStudyHours: 4,
    avoidWeekends: false,
  });

  assert.ok(result.events.length > 0);
  assert.ok(result.totalStudyMinutes > 0);
  assert.ok(result.totalBreakMinutes > 0);

  const conflicts = detectConflicts([...existing, ...result.events]);
  assert.equal(conflicts.length, 0);
});

test('rescheduleMissedSession finds earliest conflict-free slot', () => {
  const missed: StudyEvent = {
    id: 'm1',
    title: 'Missed Revision',
    description: '',
    category: 'revision',
    calendarScope: 'academic',
    date: '2026-11-28',
    startTime: '10:00',
    endTime: '11:00',
    priority: 'high',
    recurrence: 'none',
    reminderMinutes: 10,
    completed: false,
    location: '',
    link: '',
    notes: '',
    subtasks: [],
    attachments: [],
    createdAt: '2026-11-28T00:00:00Z',
  };

  const blocker: StudyEvent = {
    ...missed,
    id: 'b1',
    date: '2026-11-30',
    startTime: '07:00',
    endTime: '10:00',
  };

  const moved = rescheduleMissedSession(missed, [blocker], '2026-11-30', '07:00', '18:00');
  assert.ok(moved);
  assert.equal(moved.date, '2026-11-30');
  assert.equal(moved.startTime, '10:00');
  assert.equal(moved.endTime, '11:00');
});
