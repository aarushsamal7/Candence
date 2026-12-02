import {
  CategoryId,
  PriorityLevel,
  StudyEvent,
  StudySchedulerConfig,
  SubjectPlanInput,
} from '../types';
import {
  addDays,
  expandRecurringEvents,
  findFreeSlots,
  formatMinutesToHHMM,
  parseDateKey,
  parseTimeToMinutes,
} from './calendarMath';

export interface GeneratedScheduleResult {
  events: StudyEvent[];
  totalStudyMinutes: number;
  totalBreakMinutes: number;
  subjectBreakdown: Record<string, number>;
  unallocatedSubjects: CategoryId[];
}

const PRIORITY_WEIGHT: Record<PriorityLevel, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export function generateIntelligentSchedule(
  subjects: SubjectPlanInput[],
  existingEvents: StudyEvent[],
  config: StudySchedulerConfig
): GeneratedScheduleResult {
  if (subjects.length === 0 || config.daysCount <= 0) {
    return {
      events: [],
      totalStudyMinutes: 0,
      totalBreakMinutes: 0,
      subjectBreakdown: {},
      unallocatedSubjects: [],
    };
  }

  const endDate = addDays(config.startDate, config.daysCount - 1);
  const expandedExisting = expandRecurringEvents(existingEvents, config.startDate, endDate);

  // Track remaining weekly target minutes per subject scaled to daysCount
  const remainingMinutes = new Map<string, number>();
  const chapterCursor = new Map<string, number>();
  for (const sub of subjects) {
    const scaledMins = Math.round((sub.targetHoursPerWeek * 60 * config.daysCount) / 7);
    remainingMinutes.set(sub.id, Math.max(config.sessionMinutes, scaledMins));
    chapterCursor.set(sub.id, 0);
  }

  const generated: StudyEvent[] = [];
  const subjectBreakdown: Record<string, number> = {};
  let totalStudyMinutes = 0;
  let totalBreakMinutes = 0;
  let lastCategoryScheduled: CategoryId | null = null;

  for (let d = 0; d < config.daysCount; d++) {
    const dateKey = addDays(config.startDate, d);
    const dow = parseDateKey(dateKey).getDay();
    if (config.avoidWeekends && (dow === 0 || dow === 6)) {
      continue;
    }

    const dayExisting = [
      ...expandedExisting.filter((e) => e.date === dateKey),
      ...generated.filter((e) => e.date === dateKey),
    ];

    const freeSlots = findFreeSlots(
      dayExisting,
      config.dailyStartTime,
      config.dailyEndTime,
      config.sessionMinutes
    );

    let dailyAllocated = 0;
    const maxDailyMins = config.maxDailyStudyHours * 60;

    for (const slot of freeSlots) {
      let cursorMin = parseTimeToMinutes(slot.startTime);
      const slotEndMin = parseTimeToMinutes(slot.endTime);

      while (
        cursorMin + config.sessionMinutes <= slotEndMin &&
        dailyAllocated + config.sessionMinutes <= maxDailyMins
      ) {
        // Score eligible subjects: remaining mins + exam urgency + priority + anti-consecutive diversity
        const candidates = subjects
          .filter((s) => (remainingMinutes.get(s.id) ?? 0) > 0)
          .map((s) => {
            const rem = remainingMinutes.get(s.id) ?? 0;
            const daysToExam = s.examDate
              ? Math.max(
                  1,
                  Math.round(
                    (parseDateKey(s.examDate).getTime() - parseDateKey(dateKey).getTime()) /
                      86400000
                  )
                )
              : 45;
            const examUrgency = Math.max(0, 30 - Math.min(30, daysToExam)) * 1.5;
            const diversityBonus = s.category !== lastCategoryScheduled ? 25 : -15;
            const score = PRIORITY_WEIGHT[s.priority] * 20 + rem / 15 + examUrgency + diversityBonus;
            return { sub: s, score };
          })
          .sort((a, b) => b.score - a.score);

        if (candidates.length === 0) break;

        const chosen = candidates[0].sub;
        const chIdx = chapterCursor.get(chosen.id) ?? 0;
        const chapterName =
          chosen.chapters.length > 0
            ? chosen.chapters[chIdx % chosen.chapters.length]
            : 'Core Study Block';
        chapterCursor.set(chosen.id, chIdx + 1);

        // Decide whether this session is focused study, revision, or practice
        let sessionCategory: CategoryId = chosen.category;
        let titlePrefix = 'Study';
        if (chosen.includeRevision && chIdx > 0 && chIdx % 3 === 1) {
          sessionCategory = 'revision';
          titlePrefix = 'Revision';
        } else if (chosen.includePractice && chIdx > 0 && chIdx % 3 === 2) {
          sessionCategory = 'practice-sessions';
          titlePrefix = 'Practice';
        }

        const startTime = formatMinutesToHHMM(cursorMin);
        const endTime = formatMinutesToHHMM(cursorMin + config.sessionMinutes);

        generated.push({
          id: `gen-${dateKey}-${cursorMin}-${chosen.id}`,
          title: `${titlePrefix}: ${chapterName}`,
          description: `Auto-scheduled ${chosen.category.replace('-', ' ')} block`,
          category: sessionCategory,
          calendarScope: 'academic',
          date: dateKey,
          startTime,
          endTime,
          priority: chosen.priority,
          recurrence: 'none',
          reminderMinutes: 10,
          completed: false,
          location: 'Study Desk',
          link: '',
          notes: `Chapter focus: ${chapterName}`,
          subtasks: [],
          attachments: [],
          isGenerated: true,
          createdAt: new Date().toISOString(),
        });

        remainingMinutes.set(
          chosen.id,
          Math.max(0, (remainingMinutes.get(chosen.id) ?? 0) - config.sessionMinutes)
        );
        dailyAllocated += config.sessionMinutes;
        totalStudyMinutes += config.sessionMinutes;
        subjectBreakdown[chosen.category] =
          (subjectBreakdown[chosen.category] ?? 0) + config.sessionMinutes;
        lastCategoryScheduled = chosen.category;
        cursorMin += config.sessionMinutes;

        // Insert break if configured and room remains
        if (
          config.breakMinutes > 0 &&
          cursorMin + config.breakMinutes + config.sessionMinutes <= slotEndMin &&
          dailyAllocated + config.sessionMinutes <= maxDailyMins
        ) {
          generated.push({
            id: `gen-brk-${dateKey}-${cursorMin}`,
            title: 'Rest & Hydration Break',
            description: 'Scheduled recovery interval to prevent study fatigue',
            category: 'breaks',
            calendarScope: 'academic',
            date: dateKey,
            startTime: formatMinutesToHHMM(cursorMin),
            endTime: formatMinutesToHHMM(cursorMin + config.breakMinutes),
            priority: 'low',
            recurrence: 'none',
            reminderMinutes: 0,
            completed: false,
            location: '',
            link: '',
            notes: '',
            subtasks: [],
            attachments: [],
            isGenerated: true,
            createdAt: new Date().toISOString(),
          });
          totalBreakMinutes += config.breakMinutes;
          cursorMin += config.breakMinutes;
        }
      }
    }
  }

  const unallocatedSubjects = subjects
    .filter((s) => (remainingMinutes.get(s.id) ?? 0) >= config.sessionMinutes)
    .map((s) => s.category);

  return {
    events: generated,
    totalStudyMinutes,
    totalBreakMinutes,
    subjectBreakdown,
    unallocatedSubjects,
  };
}

export function findMissedStudyEvents(events: StudyEvent[], todayKey: string): StudyEvent[] {
  return events.filter(
    (ev) =>
      ev.date < todayKey &&
      !ev.completed &&
      ev.calendarScope === 'academic' &&
      ev.category !== 'breaks' &&
      ev.recurrence === 'none'
  );
}

export function rescheduleMissedSession(
  missed: StudyEvent,
  allEvents: StudyEvent[],
  targetStartDate: string,
  windowStart = '07:00',
  windowEnd = '22:00'
): StudyEvent | null {
  const duration = Math.max(
    30,
    parseTimeToMinutes(missed.endTime) - parseTimeToMinutes(missed.startTime)
  );
  for (let offset = 0; offset < 14; offset++) {
    const candidateDate = addDays(targetStartDate, offset);
    const dayEvents = expandRecurringEvents(allEvents, candidateDate, candidateDate);
    const free = findFreeSlots(dayEvents, windowStart, windowEnd, duration);
    if (free.length > 0) {
      const slot = free[0];
      const startMin = parseTimeToMinutes(slot.startTime);
      return {
        ...missed,
        date: candidateDate,
        startTime: formatMinutesToHHMM(startMin),
        endTime: formatMinutesToHHMM(startMin + duration),
      };
    }
  }
  return null;
}
