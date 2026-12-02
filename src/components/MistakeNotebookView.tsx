import React, { useMemo, useState } from 'react';
import { CalendarPlus, CheckCircle2, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CategoryId,
  MistakeEntry,
  MistakeErrorType,
  MistakeStatus,
  StudyAttachment,
} from '../types';
import {
  buildRevisionEventFromMistake,
  computeMistakeStats,
  filterMistakes,
} from '../utils/mistakeHelper';
import { mergeImportedTextIntoNote } from '../utils/attachmentHelper';
import { addDays, toDateKey } from '../utils/calendarMath';
import { AttachmentStrip } from './AttachmentStrip';
import { ScrollReveal } from './MotionPrimitives';

const ERROR_TYPES: MistakeErrorType[] = [
  'Conceptual Gap',
  'Formula / Sign Error',
  'Calculation Slip',
  'Misread Question',
  'Time Pressure',
];

const STATUS_LABELS: Record<MistakeStatus, string> = {
  'needs-review': 'Needs Review',
  practiced: 'Practiced',
  mastered: 'Mastered',
};

export const MistakeNotebookView: React.FC = () => {
  const { activeWorkspace, upsertMistake, deleteMistake, openNewEventModal } = useApp();

  const [subjectFilter, setSubjectFilter] = useState<CategoryId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<MistakeStatus | 'all'>('all');
  const [errorFilter, setErrorFilter] = useState<MistakeErrorType | 'all'>('all');
  const [search, setSearch] = useState('');

  // Form state
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<CategoryId>('mathematics');
  const [chapter, setChapter] = useState('');
  const [source, setSource] = useState('');
  const [errorType, setErrorType] = useState<MistakeErrorType>('Conceptual Gap');
  const [whatWentWrong, setWhatWentWrong] = useState('');
  const [correctTakeaway, setCorrectTakeaway] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<StudyAttachment[]>([]);

  const stats = useMemo(
    () => computeMistakeStats(activeWorkspace.mistakes),
    [activeWorkspace.mistakes]
  );

  const filtered = useMemo(
    () =>
      filterMistakes(activeWorkspace.mistakes, {
        subject: subjectFilter,
        status: statusFilter,
        errorType: errorFilter,
        query: search,
      }),
    [activeWorkspace.mistakes, subjectFilter, statusFilter, errorFilter, search]
  );

  const weakestCategoryLabel = stats.weakestSubject
    ? activeWorkspace.categories.find((c) => c.id === stats.weakestSubject)?.label ?? stats.weakestSubject
    : 'None';

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    const entry: MistakeEntry = {
      id: `mst-${Date.now()}`,
      title: title.trim(),
      subject,
      chapter: chapter.trim(),
      source: source.trim(),
      errorType,
      whatWentWrong: whatWentWrong.trim(),
      correctTakeaway: correctTakeaway.trim(),
      status: 'needs-review',
      revisionCount: 0,
      createdAt: now,
      updatedAt: now,
      attachments: pendingAttachments,
    };
    upsertMistake(entry);
    setTitle('');
    setChapter('');
    setSource('');
    setWhatWentWrong('');
    setCorrectTakeaway('');
    setPendingAttachments([]);
  };

  const handleMarkRevised = (m: MistakeEntry) => {
    const nextCount = m.revisionCount + 1;
    const nextStatus: MistakeStatus =
      nextCount >= 3 ? 'mastered' : m.status === 'needs-review' ? 'practiced' : m.status;
    upsertMistake({
      ...m,
      revisionCount: nextCount,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-5">
      {/* Real Stats Summary */}
      <ScrollReveal>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-panel bento-card p-4">
            <div className="text-xs text-[var(--cadence-text-muted)]">Logged Mistakes</div>
            <div className="font-mono-tabular text-2xl font-bold mt-1">{stats.total}</div>
          </div>
          <div className="glass-panel bento-card p-4">
            <div className="text-xs text-[var(--cadence-text-muted)]">Needs Review</div>
            <div className="font-mono-tabular text-2xl font-bold mt-1 text-amber-600 dark:text-amber-400">
              {stats.needsReview}
            </div>
          </div>
          <div className="glass-panel bento-card p-4">
            <div className="text-xs text-[var(--cadence-text-muted)]">Mastered</div>
            <div className="font-mono-tabular text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
              {stats.mastered}
            </div>
          </div>
          <div className="glass-panel bento-card p-4">
            <div className="text-xs text-[var(--cadence-text-muted)]">Priority Focus Subject</div>
            <div className="font-display text-lg font-bold mt-1 truncate">{weakestCategoryLabel}</div>
          </div>
        </div>
      </ScrollReveal>

      {/* Log New Mistake Form */}
      <ScrollReveal delay={0.04}>
        <form onSubmit={handleAdd} className="glass-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold">Mistake Notebook</h2>
            <p className="text-xs text-[var(--cadence-text-muted)]">
              Capture problem errors, diagnose root causes, and schedule spaced revision blocks.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Question / mistake summary..."
            aria-label="Mistake title"
            required
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <select
            aria-label="Mistake subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value as CategoryId)}
            className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          >
            {activeWorkspace.categories
              .filter((c) => c.isAcademic)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
          </select>
          <select
            aria-label="Error type"
            value={errorType}
            onChange={(e) => setErrorType(e.target.value as MistakeErrorType)}
            className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          >
            {ERROR_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <input
            type="text"
            value={chapter}
            onChange={(e) => setChapter(e.target.value)}
            placeholder="Chapter / Topic (optional)"
            className="px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <input
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Source e.g. Mock Paper #2, Ch. 5 Q14 (optional)"
            className="px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          <textarea
            rows={2}
            value={whatWentWrong}
            onChange={(e) => setWhatWentWrong(e.target.value)}
            placeholder="What went wrong / why did I miss it?"
            className="px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <textarea
            rows={2}
            value={correctTakeaway}
            onChange={(e) => setCorrectTakeaway(e.target.value)}
            placeholder="Correct concept, formula, or rule to remember..."
            className="px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
        </div>

          <div className="pt-2 border-t border-[var(--cadence-border)]">
            <AttachmentStrip
              attachments={pendingAttachments}
              onChange={setPendingAttachments}
              onImportTextIntoNote={(fileName, text) =>
                setCorrectTakeaway((prev) =>
                  mergeImportedTextIntoNote(prev, fileName, text)
                )
              }
              title="Attach Problem Photos, PDFs, Notes Files or Write Solution Sketch"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
          >
            <Plus className="w-3.5 h-3.5" /> Log Mistake
          </button>
        </form>
      </ScrollReveal>

      {/* Filters */}
      <div className="glass-panel p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--cadence-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search mistakes, chapters, takeaways..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
        </div>
        <select
          aria-label="Filter by subject"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value as CategoryId | 'all')}
          className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
        >
          <option value="all">All Subjects</option>
          {activeWorkspace.categories
            .filter((c) => c.isAcademic)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
        </select>
        <select
          aria-label="Filter by error type"
          value={errorFilter}
          onChange={(e) => setErrorFilter(e.target.value as MistakeErrorType | 'all')}
          className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
        >
          <option value="all">All Error Types</option>
          {ERROR_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as MistakeStatus | 'all')}
          className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
        >
          <option value="all">All Statuses</option>
          <option value="needs-review">Needs Review</option>
          <option value="practiced">Practiced</option>
          <option value="mastered">Mastered</option>
        </select>
      </div>

      {/* Entries List */}
      {filtered.length === 0 ? (
        <div className="glass-panel p-10 text-center space-y-2">
          <div className="text-sm font-semibold">No mistakes logged yet</div>
          <p className="text-xs text-[var(--cadence-text-muted)] max-w-md mx-auto">
            Add tricky problems from homework, quizzes, or mock exams above to turn every error into a targeted revision block.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((m, idx) => {
            const cat = activeWorkspace.categories.find((c) => c.id === m.subject);
            return (
              <ScrollReveal key={m.id} delay={idx * 0.04}>
                <article className="glass-panel bento-card h-full p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-[var(--cadence-border)]">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold">{m.title}</h3>
                    <div className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
                      {cat?.label ?? m.subject}
                      {m.chapter ? ` · ${m.chapter}` : ''}
                      {m.source ? ` · ${m.source}` : ''} · {m.errorType}
                    </div>
                  </div>
                  <select
                    aria-label={`Status for ${m.title}`}
                    value={m.status}
                    onChange={(e) =>
                      upsertMistake({
                        ...m,
                        status: e.target.value as MistakeStatus,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="px-2 py-1 rounded border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)] text-[11px] font-medium shrink-0"
                  >
                    {(['needs-review', 'practiced', 'mastered'] as MistakeStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>

                {m.whatWentWrong && (
                  <div className="text-xs space-y-0.5">
                    <div className="font-medium text-[var(--cadence-text-muted)]">What went wrong</div>
                    <p className="leading-relaxed">{m.whatWentWrong}</p>
                  </div>
                )}

                  {m.correctTakeaway && (
                    <div className="text-xs space-y-0.5">
                      <div className="font-bold text-[var(--cadence-accent)]">Correct takeaway</div>
                      <p className="leading-relaxed">{m.correctTakeaway}</p>
                    </div>
                  )}

                  <div className="pt-2 border-t border-[var(--cadence-border)]">
                    <AttachmentStrip
                      compact
                      attachments={m.attachments ?? []}
                      onChange={(next) =>
                        upsertMistake({
                          ...m,
                          attachments: next,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      onImportTextIntoNote={(fileName, text) =>
                        upsertMistake({
                          ...m,
                          correctTakeaway: mergeImportedTextIntoNote(
                            m.correctTakeaway,
                            fileName,
                            text
                          ),
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      title="Photos, PDFs & Sketches"
                    />
                  </div>

                  <div className="pt-2 border-t border-[var(--cadence-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono-tabular text-[11px] text-[var(--cadence-text-muted)]">
                      Revised {m.revisionCount}×
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMarkRevised(m)}
                        className="px-2.5 py-1 rounded border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] inline-flex items-center gap-1"
                      >
                        {m.status === 'mastered' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <RotateCcw className="w-3 h-3" />
                        )}
                        +1 Revised
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openNewEventModal(
                            buildRevisionEventFromMistake(m, addDays(toDateKey(new Date()), 1))
                          )
                        }
                        className="px-2.5 py-1 rounded bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] inline-flex items-center gap-1"
                      >
                        <CalendarPlus className="w-3 h-3" /> Schedule Revision
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMistake(m.id)}
                        aria-label={`Delete mistake ${m.title}`}
                        className="p-1.5 rounded text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      )}
    </div>
  );
};
