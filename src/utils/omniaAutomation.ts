import { WorkspaceData } from '../types';

export type AutomationTriggerType =
  | 'pomodoro-completed'
  | 'task-completed'
  | 'event-created'
  | 'mistake-logged'
  | 'daily-checkin'
  | 'manual';

export type AutomationActionType =
  | 'create-notification'
  | 'create-revision-task'
  | 'enable-focus-shield'
  | 'award-xp';

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  requiresApproval: boolean;
  trigger: AutomationTriggerType;
  conditionSubject?: string;
  action: AutomationActionType;
  actionPayload: string;
  runCount: number;
  lastRunAt?: string;
}

export interface AutomationLogItem {
  id: string;
  ruleId: string;
  ruleName: string;
  trigger: AutomationTriggerType;
  outcome: 'executed' | 'dry-run' | 'pending-approval';
  detail: string;
  timestamp: string;
}

export interface GamificationBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
}

export interface GamificationSummary {
  xp: number;
  level: number;
  levelProgressPct: number;
  nextLevelXp: number;
  rankTitle: string;
  studyMinutesTotal: number;
  completedTasksCount: number;
  masteredMistakesCount: number;
  badges: GamificationBadge[];
}

export function computeGamificationSummary(
  ws: WorkspaceData,
  extraXp = 0,
  knowledgeNodeCount = 0,
  automationRuns = 0
): GamificationSummary {
  const studyMinutesTotal = ws.focusSessions.reduce((acc, s) => acc + (s.actualMinutes || 0), 0);
  const completedTasksCount = ws.tasks.filter((t) => t.completed).length;
  const masteredMistakesCount = ws.mistakes.filter((m) => m.status === 'mastered').length;
  const habitCheckins = ws.habits.reduce((acc, h) => acc + h.completedDates.length, 0);

  const xp = Math.max(
    0,
    Math.round(
      studyMinutesTotal * 2 +
        completedTasksCount * 35 +
        masteredMistakesCount * 45 +
        ws.notes.length * 20 +
        ws.journals.length * 25 +
        habitCheckins * 15 +
        knowledgeNodeCount * 15 +
        automationRuns * 10 +
        extraXp
    )
  );

  const level = Math.floor(Math.sqrt(xp / 120)) + 1;
  const currentFloorXp = Math.pow(level - 1, 2) * 120;
  const nextLevelXp = Math.pow(level, 2) * 120;
  const span = Math.max(1, nextLevelXp - currentFloorXp);
  const levelProgressPct = Math.min(100, Math.round(((xp - currentFloorXp) / span) * 100));

  const rankTitle =
    level >= 15
      ? 'Omnia Polymath'
      : level >= 10
        ? 'Research Architect'
        : level >= 6
          ? 'Deep Focus Scholar'
          : level >= 3
            ? 'Methodical Learner'
            : 'Explorer';

  const badges: GamificationBadge[] = [
    {
      id: 'badge-first-focus',
      title: 'Deep Work Spark',
      description: 'Log at least 25 focus minutes.',
      unlocked: studyMinutesTotal >= 25,
      progressText: `${Math.min(25, studyMinutesTotal)}/25 min`,
    },
    {
      id: 'badge-task-finisher',
      title: 'Execution Engine',
      description: 'Complete 5 academic tasks.',
      unlocked: completedTasksCount >= 5,
      progressText: `${Math.min(5, completedTasksCount)}/5 tasks`,
    },
    {
      id: 'badge-mistake-master',
      title: 'Error Alchemist',
      description: 'Master 3 logged mistakes in Mistake Notebook.',
      unlocked: masteredMistakesCount >= 3,
      progressText: `${Math.min(3, masteredMistakesCount)}/3 mastered`,
    },
    {
      id: 'badge-note-curator',
      title: 'Knowledge Curator',
      description: 'Create 3 study notes or concept links.',
      unlocked: ws.notes.length + knowledgeNodeCount >= 3,
      progressText: `${Math.min(3, ws.notes.length + knowledgeNodeCount)}/3 items`,
    },
    {
      id: 'badge-habit-rhythm',
      title: 'Steady Cadence',
      description: 'Record 7 habit check-ins.',
      unlocked: habitCheckins >= 7,
      progressText: `${Math.min(7, habitCheckins)}/7 check-ins`,
    },
    {
      id: 'badge-automation-builder',
      title: 'Systems Thinker',
      description: 'Run 2 personal automations.',
      unlocked: automationRuns >= 2,
      progressText: `${Math.min(2, automationRuns)}/2 runs`,
    },
  ];

  return {
    xp,
    level,
    levelProgressPct,
    nextLevelXp,
    rankTitle,
    studyMinutesTotal,
    completedTasksCount,
    masteredMistakesCount,
    badges,
  };
}

export function shouldTriggerAutomation(
  rule: AutomationRule,
  trigger: AutomationTriggerType,
  subjectContext?: string
): boolean {
  if (!rule.enabled) return false;
  if (rule.trigger !== trigger && trigger !== 'manual') return false;
  if (
    rule.conditionSubject &&
    rule.conditionSubject !== 'all' &&
    subjectContext &&
    rule.conditionSubject !== subjectContext
  ) {
    return false;
  }
  return true;
}

export interface UniversalSearchHit {
  id: string;
  kind: 'Event' | 'Task' | 'Note' | 'Mistake' | 'Bookmark' | 'Glossary' | 'Snippet' | 'File';
  title: string;
  subtitle: string;
  targetNav: WorkspaceNavHint;
}

export type WorkspaceNavHint =
  | 'calendar'
  | 'tasks'
  | 'notes'
  | 'mistakes'
  | 'knowledge'
  | 'utilities'
  | 'files';

export function runUniversalSearch(
  ws: WorkspaceData,
  queryText: string,
  extras: {
    bookmarks: Array<{ id: string; title: string; url: string; tags: string[] }>;
    glossary: Array<{ id: string; term: string; definition: string }>;
    snippets: Array<{ id: string; title: string; language: string; code: string }>;
    files: Array<{ id: string; name: string; folder: string; tags: string[] }>;
  }
): UniversalSearchHit[] {
  const raw = queryText.trim().toLowerCase();
  if (!raw) return [];

  // Optional operator syntax like `type:note calc`
  let typeFilter = '';
  let q = raw;
  const opMatch = raw.match(/^type:([a-z]+)\s*(.*)$/);
  if (opMatch) {
    typeFilter = opMatch[1];
    q = opMatch[2].trim();
  }

  const hits: UniversalSearchHit[] = [];
  const allow = (kind: string) => !typeFilter || kind.toLowerCase().startsWith(typeFilter);

  if (allow('event')) {
    for (const ev of ws.events) {
      if (!q || ev.title.toLowerCase().includes(q) || ev.category.toLowerCase().includes(q)) {
        hits.push({ id: ev.id, kind: 'Event', title: ev.title, subtitle: `${ev.date} · ${ev.startTime}`, targetNav: 'calendar' });
      }
    }
  }
  if (allow('task')) {
    for (const t of ws.tasks) {
      if (!q || t.title.toLowerCase().includes(q) || t.chapter.toLowerCase().includes(q)) {
        hits.push({ id: t.id, kind: 'Task', title: t.title, subtitle: `${t.category} · Due ${t.dueDate}`, targetNav: 'tasks' });
      }
    }
  }
  if (allow('note')) {
    for (const n of ws.notes) {
      if (!q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)) {
        hits.push({ id: n.id, kind: 'Note', title: n.title, subtitle: `${n.folder} · ${n.subject}`, targetNav: 'notes' });
      }
    }
  }
  if (allow('mistake')) {
    for (const m of ws.mistakes) {
      if (!q || m.title.toLowerCase().includes(q) || m.whatWentWrong.toLowerCase().includes(q)) {
        hits.push({ id: m.id, kind: 'Mistake', title: m.title, subtitle: `${m.errorType} · ${m.status}`, targetNav: 'mistakes' });
      }
    }
  }
  if (allow('bookmark')) {
    for (const b of extras.bookmarks) {
      if (!q || b.title.toLowerCase().includes(q) || b.tags.some((tg) => tg.toLowerCase().includes(q))) {
        hits.push({ id: b.id, kind: 'Bookmark', title: b.title, subtitle: b.url, targetNav: 'knowledge' });
      }
    }
  }
  if (allow('glossary')) {
    for (const g of extras.glossary) {
      if (!q || g.term.toLowerCase().includes(q) || g.definition.toLowerCase().includes(q)) {
        hits.push({ id: g.id, kind: 'Glossary', title: g.term, subtitle: g.definition.slice(0, 70), targetNav: 'utilities' });
      }
    }
  }
  if (allow('snippet')) {
    for (const s of extras.snippets) {
      if (!q || s.title.toLowerCase().includes(q) || s.language.toLowerCase().includes(q)) {
        hits.push({ id: s.id, kind: 'Snippet', title: s.title, subtitle: s.language, targetNav: 'utilities' });
      }
    }
  }
  if (allow('file')) {
    for (const f of extras.files) {
      if (!q || f.name.toLowerCase().includes(q) || f.tags.some((tg) => tg.toLowerCase().includes(q))) {
        hits.push({ id: f.id, kind: 'File', title: f.name, subtitle: f.folder, targetNav: 'files' });
      }
    }
  }

  return hits.slice(0, 30);
}
