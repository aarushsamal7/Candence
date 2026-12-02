import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDailyStats,
  calculateHabitConsistency,
  calculatePomodoroSummary,
  calculateSubjectDistribution,
} from './analyticsMath';
import { FocusSessionRecord, HabitItem, StudyEvent, TaskItem } from '../types';

test('analytics strictly computes from real recorded sessions, events, and tasks', () => {
  const events: StudyEvent[] = [
    {
      id: 'e1',
      title: 'Calculus Study',
      description: '',
      category: 'mathematics',
      calendarScope: 'academic',
      date: '2026-11-30',
      startTime: '09:00',
      endTime: '10:30',
      priority: 'high',
      recurrence: 'none',
      reminderMinutes: 10,
      completed: true,
      location: '',
      link: '',
      notes: '',
      subtasks: [],
      attachments: [],
      createdAt: '2026-11-30T00:00:00Z',
    },
  ];

  const tasks: TaskItem[] = [
    {
      id: 't1',
      title: 'Problem Set 4',
      description: '',
      subject: 'mathematics',
      chapter: 'Integrals',
      category: 'Homework',
      priority: 'high',
      dueDate: '2026-11-30',
      dueTime: '18:00',
      estimatedMinutes: 45,
      actualMinutes: 40,
      checklist: [],
      attachments: [],
      notes: '',
      tags: [],
      reminderMinutes: 0,
      recurrence: 'none',
      completed: true,
      completedAt: '2026-11-30T15:00:00Z',
      createdAt: '2026-11-29T00:00:00Z',
    },
  ];

  const sessions: FocusSessionRecord[] = [
    {
      id: 'f1',
      subject: 'physics',
      taskTitle: 'Optics',
      mode: 'focus',
      plannedMinutes: 25,
      actualMinutes: 25,
      completed: true,
      interrupted: false,
      startedAt: '2026-11-30T11:00:00Z',
      endedAt: '2026-11-30T11:25:00Z',
      date: '2026-11-30',
    },
  ];

  const daily = calculateDailyStats('2026-11-30', events, tasks, sessions);
  assert.equal(daily.plannedStudyMinutes, 90);
  assert.equal(daily.actualEventMinutes, 90);
  assert.equal(daily.totalFocusMinutes, 25);
  assert.equal(daily.completedTasks, 1);

  const dist = calculateSubjectDistribution(sessions, events);
  assert.equal(dist.length, 2);
  assert.equal(dist[0].category, 'mathematics');
  assert.equal(dist[0].minutes, 90);

  const pom = calculatePomodoroSummary(sessions);
  assert.equal(pom.completedSessions, 1);
  assert.equal(pom.totalMinutes, 25);
});

test('habit consistency calculates percentage without harsh penalties', () => {
  const habit: HabitItem = {
    id: 'h1',
    title: 'Evening Flashcards',
    category: 'Revision',
    targetDaysPerWeek: 7,
    completedDates: ['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30'],
    paused: false,
  };
  const pct = calculateHabitConsistency(habit, '2026-11-30', 7);
  assert.equal(pct, 100);
});
