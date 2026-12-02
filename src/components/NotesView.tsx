import React, { useMemo, useState } from 'react';
import { History, Paperclip, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryId, NoteEntry, NoteKind } from '../types';
import { mergeImportedTextIntoNote } from '../utils/attachmentHelper';
import { AttachmentStrip } from './AttachmentStrip';
import { ScrollReveal } from './MotionPrimitives';

const NOTE_KINDS: Array<{ id: NoteKind; label: string }> = [
  { id: 'quick', label: 'Quick Note' },
  { id: 'subject', label: 'Subject Note' },
  { id: 'chapter', label: 'Chapter Note' },
  { id: 'formula', label: 'Formula Sheet' },
  { id: 'question', label: 'Important Questions' },
  { id: 'revision', label: 'Revision Note' },
  { id: 'strategy', label: 'Exam Strategy' },
];

export const NotesView: React.FC = () => {
  const { activeWorkspace, upsertNote, deleteNote } = useApp();
  const [selectedId, setSelectedId] = useState<string>(activeWorkspace.notes[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<NoteKind | 'all'>('all');
  const [showPreview, setShowPreview] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const filteredNotes = useMemo(() => {
    return activeWorkspace.notes.filter((n) => {
      if (kindFilter !== 'all' && n.kind !== kindFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [activeWorkspace.notes, kindFilter, search]);

  const activeNote =
    activeWorkspace.notes.find((n) => n.id === selectedId) ?? filteredNotes[0] ?? null;

  const createNote = () => {
    const note: NoteEntry = {
      id: `note-${Date.now()}`,
      title: 'Untitled Study Note',
      kind: 'subject',
      subject: 'mathematics',
      chapter: '',
      folder: 'General',
      tags: [],
      favorite: false,
      content: '# New Topic\n\n- Key definition\n- Core formula: E = mc^2\n\n[ ] Review problems',
      updatedAt: new Date().toISOString(),
      versions: [],
      attachments: [],
    };
    upsertNote(note);
    setSelectedId(note.id);
  };

  const insertSnippet = (snippet: string) => {
    if (!activeNote) return;
    upsertNote({
      ...activeNote,
      content: `${activeNote.content}\n${snippet}`,
      updatedAt: new Date().toISOString(),
    });
  };

  const saveSnapshot = () => {
    if (!activeNote) return;
    upsertNote({
      ...activeNote,
      versions: [
        {
          id: `v-${Date.now()}`,
          savedAt: new Date().toISOString(),
          title: activeNote.title,
          content: activeNote.content,
        },
        ...activeNote.versions.slice(0, 9),
      ],
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[620px]">
      {/* Left Note List */}
      <ScrollReveal className="lg:col-span-4">
        <div className="glass-panel p-4 flex flex-col gap-3 h-full">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold">Academic Notebook</h2>
          <button
            type="button"
            onClick={createNote}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> New Note
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--cadence-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, formulas, tags..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
          />
        </div>

        <select
          aria-label="Filter note type"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as NoteKind | 'all')}
          className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        >
          <option value="all">All Note Types</option>
          {NOTE_KINDS.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>

        <ul className="space-y-1.5 overflow-y-auto flex-1">
          {filteredNotes.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => setSelectedId(n.id)}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                  activeNote?.id === n.id
                    ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                    : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold truncate">{n.title}</span>
                  {n.favorite && <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />}
                </div>
                <div className="text-[11px] text-[var(--cadence-text-muted)] mt-0.5 truncate flex items-center gap-1.5">
                  <span>{NOTE_KINDS.find((k) => k.id === n.kind)?.label} · {n.folder}</span>
                  {(n.attachments?.length ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-[var(--cadence-accent)] font-bold">
                      <Paperclip className="w-3 h-3" /> {n.attachments?.length}
                    </span>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
        </div>
      </ScrollReveal>

      {/* Right Editor */}
      <ScrollReveal delay={0.05} className="lg:col-span-8">
        <div className="glass-panel p-5 flex flex-col gap-3 h-full">
        {!activeNote ? (
          <div className="m-auto text-center text-xs text-[var(--cadence-text-muted)]">
            Select or create a note to start writing.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--cadence-border)]">
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) =>
                  upsertNote({
                    ...activeNote,
                    title: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                aria-label="Note title"
                className="font-display text-lg font-semibold bg-transparent focus:outline-none flex-1 min-w-[200px]"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => upsertNote({ ...activeNote, favorite: !activeNote.favorite })}
                  aria-label="Favorite note"
                  className="p-2 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      activeNote.favorite ? 'text-amber-500 fill-amber-500' : ''
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={saveSnapshot}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
                >
                  Save Version
                </button>
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  className="p-2 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
                  title="Version History"
                  aria-label="Version history"
                >
                  <History className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
                >
                  {showPreview ? 'Edit' : 'Preview'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteNote(activeNote.id)}
                  aria-label="Delete note"
                  className="p-2 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <select
                value={activeNote.kind}
                onChange={(e) => upsertNote({ ...activeNote, kind: e.target.value as NoteKind })}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                {NOTE_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
              <select
                value={activeNote.subject}
                onChange={(e) =>
                  upsertNote({ ...activeNote, subject: e.target.value as CategoryId })
                }
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                {activeWorkspace.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={activeNote.folder}
                placeholder="Folder"
                onChange={(e) => upsertNote({ ...activeNote, folder: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <input
                type="text"
                value={activeNote.tags.join(', ')}
                placeholder="Tags (comma-separated)"
                onChange={(e) =>
                  upsertNote({
                    ...activeNote,
                    tags: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
            </div>

            {/* Formatting Toolbar */}
            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                { label: 'H2', snip: '## Section Heading' },
                { label: 'Bullet', snip: '- Bullet point' },
                { label: 'Numbered', snip: '1. Numbered step' },
                { label: 'Checklist', snip: '[ ] Task item' },
                { label: 'Table', snip: '| Concept | Formula |\n| --- | --- |\n| Work | W = F * d |' },
                { label: 'Code', snip: '```\n// code block\n```' },
                { label: 'Math', snip: '$$ \\int_a^b f(x)\\,dx = F(b) - F(a) $$' },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => insertSnippet(btn.snip)}
                  className="px-2.5 py-1 rounded border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {showHistory && (
              <div className="p-3 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] space-y-2 text-xs">
                <div className="font-semibold">Version History ({activeNote.versions.length})</div>
                {activeNote.versions.length === 0 ? (
                  <p className="text-[var(--cadence-text-muted)]">
                    No manual snapshots yet. Click &ldquo;Save Version&rdquo; anytime.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {activeNote.versions.map((v) => (
                      <li key={v.id} className="flex items-center justify-between">
                        <span>{new Date(v.savedAt).toLocaleString()}</span>
                        <button
                          type="button"
                          onClick={() =>
                            upsertNote({
                              ...activeNote,
                              title: v.title,
                              content: v.content,
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          className="text-[var(--cadence-accent)] hover:underline"
                        >
                          Restore
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {showPreview ? (
              <div className="flex-1 p-4 rounded-xl bg-[var(--cadence-surface-muted)]/40 border border-[var(--cadence-border)] whitespace-pre-wrap text-sm leading-relaxed overflow-y-auto">
                {activeNote.content}
              </div>
            ) : (
              <textarea
                value={activeNote.content}
                onChange={(e) =>
                  upsertNote({
                    ...activeNote,
                    content: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                rows={16}
                aria-label="Note content editor"
                className="flex-1 w-full p-4 rounded-xl bg-[var(--cadence-surface-muted)]/40 border border-[var(--cadence-border)] text-sm font-mono-tabular leading-relaxed focus:outline-none"
              />
            )}

            <div className="pt-2 border-t border-[var(--cadence-border)]">
              <AttachmentStrip
                attachments={activeNote.attachments ?? []}
                onChange={(next) =>
                  upsertNote({
                    ...activeNote,
                    attachments: next,
                    updatedAt: new Date().toISOString(),
                  })
                }
                onImportTextIntoNote={(fileName, text) =>
                  upsertNote({
                    ...activeNote,
                    content: mergeImportedTextIntoNote(activeNote.content, fileName, text),
                    updatedAt: new Date().toISOString(),
                  })
                }
              />
            </div>

            <div className="text-[11px] text-[var(--cadence-text-muted)]">
              Autosaved · Last updated {new Date(activeNote.updatedAt).toLocaleString()}
            </div>
          </>
        )}
        </div>
      </ScrollReveal>
    </div>
  );
};
