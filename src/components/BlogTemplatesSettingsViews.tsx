import React, { useMemo, useRef, useState } from 'react';
import { Bookmark, Check, Download, Plus, RotateCcw, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BLOG_ARTICLES, THEME_PRESETS } from '../data/seedData';
import {
  AppSettings,
  BackgroundIllustrationId,
  BlogArticle,
  ColorModeChoice,
  NumberFontFamilyChoice,
  StudyEvent,
  ThemeId,
} from '../types';
import { addDays, toDateKey } from '../utils/calendarMath';

export const BlogView: React.FC = () => {
  const { activeWorkspace, toggleBookmarkArticle, markArticleProgress, addPersonalArticle } =
    useApp();

  const allArticles = useMemo(
    () => [...activeWorkspace.personalArticles, ...BLOG_ARTICLES],
    [activeWorkspace.personalArticles]
  );

  const [selectedId, setSelectedId] = useState<string>(allArticles[0].id);
  const [catFilter, setCatFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [writingNew, setWritingNew] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');

  const categories = [
    'All',
    'Bookmarks',
    'Study Techniques',
    'Time Management',
    'Productivity',
    'Examination Preparation',
    'Note-Making',
    'Revision Strategies',
  ];

  const filtered = allArticles.filter((a) => {
    if (catFilter === 'Bookmarks' && !activeWorkspace.bookmarkedArticles.includes(a.id)) return false;
    if (catFilter !== 'All' && catFilter !== 'Bookmarks' && a.category !== catFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q);
    }
    return true;
  });

  const activeArticle = allArticles.find((a) => a.id === selectedId) ?? filtered[0] ?? allArticles[0];
  const featured = BLOG_ARTICLES.find((a) => a.featured) ?? BLOG_ARTICLES[0];

  const handlePublishPersonal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim() || !draftBody.trim()) return;
    const art: BlogArticle = {
      id: `p-art-${Date.now()}`,
      title: draftTitle.trim(),
      category: 'Academic Motivation',
      author: 'Personal Entry',
      publishedDate: toDateKey(new Date()),
      readMinutes: Math.max(1, Math.round(draftBody.split(/\s+/).length / 180)),
      excerpt: draftBody.slice(0, 120) + '...',
      body: draftBody.split('\n\n').filter(Boolean),
      isPersonal: true,
    };
    addPersonalArticle(art);
    setSelectedId(art.id);
    setDraftTitle('');
    setDraftBody('');
    setWritingNew(false);
  };

  return (
    <div className="space-y-6">
      {/* Featured Editorial Banner */}
      <div className="glass-panel overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-6 h-56 lg:h-auto">
          <img
            src={featured.coverUrl}
            alt={featured.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-6 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs text-[var(--cadence-text-muted)]">
              Featured Essay · {featured.category} · {featured.readMinutes} min read
            </div>
            <h2 className="font-serif-editorial text-2xl font-semibold leading-snug">
              {featured.title}
            </h2>
            <p className="text-sm text-[var(--cadence-text-muted)]">{featured.excerpt}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedId(featured.id);
                markArticleProgress(featured.id, 100);
              }}
              className="px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
            >
              Read Article
            </button>
            <button
              type="button"
              onClick={() => setWritingNew((v) => !v)}
              className="px-4 py-2 rounded-lg border border-[var(--cadence-border)] text-xs font-medium hover:bg-[var(--cadence-surface-muted)]"
            >
              Write Personal Entry
            </button>
          </div>
        </div>
      </div>

      {writingNew && (
        <form onSubmit={handlePublishPersonal} className="glass-panel p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold">New Personal Study Essay</h3>
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="Title..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
          />
          <textarea
            rows={5}
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            placeholder="Write your reflections, study breakthroughs, or strategy..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
          >
            Save Personal Entry
          </button>
        </form>
      )}

      {/* Filter & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                catFilter === c
                  ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]'
                  : 'text-[var(--cadence-text-muted)] hover:bg-[var(--cadence-surface-muted)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search essays..."
          className="px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-2.5">
          {filtered.map((art) => {
            const bookmarked = activeWorkspace.bookmarkedArticles.includes(art.id);
            const prog = activeWorkspace.readArticles[art.id] ?? 0;
            return (
              <div
                key={art.id}
                onClick={() => {
                  setSelectedId(art.id);
                  markArticleProgress(art.id, 100);
                }}
                className={`glass-panel p-4 cursor-pointer space-y-1.5 transition-colors ${
                  activeArticle.id === art.id ? 'border-[var(--cadence-accent)]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold">{art.title}</div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleBookmarkArticle(art.id);
                    }}
                    aria-label={`Bookmark ${art.title}`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${
                        bookmarked ? 'text-[var(--cadence-accent)] fill-[var(--cadence-accent)]' : ''
                      }`}
                    />
                  </button>
                </div>
                <div className="text-xs text-[var(--cadence-text-muted)]">
                  {art.category} · {art.readMinutes} min · {prog > 0 ? 'Read' : 'Unread'}
                </div>
              </div>
            );
          })}
        </div>

        <article className="lg:col-span-7 glass-panel p-6 space-y-4">
          {activeArticle.coverUrl && (
            <img
              src={activeArticle.coverUrl}
              alt={activeArticle.title}
              referrerPolicy="no-referrer"
              className="w-full h-56 object-cover rounded-xl"
            />
          )}
          <div className="text-xs text-[var(--cadence-text-muted)]">
            {activeArticle.category} · {activeArticle.author} · {activeArticle.publishedDate}
          </div>
          <h2 className="font-serif-editorial text-2xl font-semibold">{activeArticle.title}</h2>
          <div className="space-y-3 text-sm leading-relaxed">
            {activeArticle.body.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
};

export const TemplatesView: React.FC = () => {
  const { upsertEvent, setActiveNav } = useApp();
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const todayKey = toDateKey(new Date());

  const templates = [
    {
      id: 'tpl-deep-stem',
      name: 'Deep STEM Exam Prep Week',
      description: 'Alternates 90m morning Mathematics & Physics blocks with afternoon Problem Solving & Mock Reviews.',
      blocks: [
        { offset: 0, title: 'Morning Math Proof & Problem Set', cat: 'mathematics' as const, start: '08:00', end: '09:30' },
        { offset: 0, title: 'Physics Derivation & Concept Review', cat: 'physics' as const, start: '10:00', end: '11:30' },
        { offset: 1, title: 'Timed Mock Practice Paper', cat: 'mock-tests' as const, start: '09:00', end: '10:30' },
        { offset: 1, title: 'Error Log & Spaced Revision', cat: 'revision' as const, start: '14:00', end: '15:00' },
      ],
    },
    {
      id: 'tpl-balanced-semester',
      name: 'Balanced University Semester Routine',
      description: 'Pairs daily lecture blocks with 45-minute same-day retrieval checkpoints and evening wind-down.',
      blocks: [
        { offset: 0, title: 'Same-Day Lecture Condensation', cat: 'revision' as const, start: '16:00', end: '16:45' },
        { offset: 1, title: 'Reading & Seminar Preparation', cat: 'english' as const, start: '11:00', end: '12:15' },
        { offset: 2, title: 'Weekly Synthesis & Planning', cat: 'other' as const, start: '17:00', end: '17:45' },
      ],
    },
    {
      id: 'tpl-sprint-weekend',
      name: 'Focused Weekend Revision Sprint',
      description: 'Structured Saturday & Sunday review windows with built-in midday outdoor breaks.',
      blocks: [
        { offset: 0, title: 'High-Weightage Chapter Review', cat: 'revision' as const, start: '09:00', end: '11:00' },
        { offset: 0, title: 'Midday Rest & Walk', cat: 'breaks' as const, start: '12:00', end: '13:00' },
        { offset: 0, title: 'Past Paper Section Drill', cat: 'practice-sessions' as const, start: '14:00', end: '15:30' },
      ],
    },
  ];

  const applyTemplate = (tpl: (typeof templates)[number]) => {
    tpl.blocks.forEach((b, i) => {
      const ev: StudyEvent = {
        id: `tpl-${tpl.id}-${Date.now()}-${i}`,
        title: b.title,
        description: `Applied from template: ${tpl.name}`,
        category: b.cat,
        calendarScope: b.cat === 'breaks' ? 'personal' : 'academic',
        date: addDays(todayKey, b.offset),
        startTime: b.start,
        endTime: b.end,
        priority: 'medium',
        recurrence: 'none',
        reminderMinutes: 15,
        completed: false,
        location: 'Study Desk',
        link: '',
        notes: '',
        subtasks: [],
        attachments: [],
        createdAt: new Date().toISOString(),
      };
      upsertEvent(ev);
    });
    setAppliedId(tpl.id);
  };

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4">
        <h2 className="font-display text-base font-semibold">Study &amp; Timetable Templates</h2>
        <p className="text-xs text-[var(--cadence-text-muted)]">
          Apply proven academic routines directly onto your active calendar.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {templates.map((tpl) => (
          <div key={tpl.id} className="glass-panel p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h3 className="font-display text-base font-semibold">{tpl.name}</h3>
              <p className="text-xs text-[var(--cadence-text-muted)] leading-relaxed">
                {tpl.description}
              </p>
              <ul className="space-y-1 pt-2 text-xs">
                {tpl.blocks.map((b, idx) => (
                  <li key={idx} className="font-mono-tabular text-[11px]">
                    Day +{b.offset} · {b.start}–{b.end} · {b.title}
                  </li>
                ))}
              </ul>
            </div>
            {appliedId === tpl.id ? (
              <button
                type="button"
                onClick={() => setActiveNav('calendar')}
                className="w-full py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium flex items-center justify-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Applied — Open Calendar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="w-full py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
              >
                Apply Template to Calendar
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    exportAllDataJSON,
    importAllDataJSON,
    resetWorkspaceData,
    activeWorkspace,
    mutateWorkspace,
  } = useApp();

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [importMsg, setImportMsg] = useState('');

  const handleExportJSON = () => {
    const data = exportAllDataJSON();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-backup-${toDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const txt = await file.text();
    const ok = importAllDataJSON(txt);
    setImportMsg(ok ? 'Workspace backup restored successfully.' : 'Invalid backup JSON file.');
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* White / Dark / Theme Mode + Parallax Background + 15 Interface Themes */}
      <section className="glass-panel p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Display Mode, Themes &amp; Liquid Glass</h2>
            <p className="text-xs text-[var(--cadence-text-muted)]">
              Switch between White Mode, Dark Mode, or Theme Mode with 15 curated themes and parallax illustrative backdrops.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]">
            {(
              [
                { id: 'white', label: 'White Mode' },
                { id: 'dark', label: 'Dark Mode' },
                { id: 'theme', label: 'Theme Mode' },
              ] as Array<{ id: ColorModeChoice; label: string }>
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => updateSettings({ colorModeChoice: mode.id })}
                className={`px-3 py-1 rounded text-xs ${
                  (settings.colorModeChoice ?? 'white') === mode.id
                    ? 'bg-[var(--cadence-surface-solid)] font-medium shadow-xs'
                    : 'text-[var(--cadence-text-muted)]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Parallax Illustrative Background Picker */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold">Parallax Illustrative Background</span>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={settings.parallaxEnabled}
                onChange={(e) => updateSettings({ parallaxEnabled: e.target.checked })}
              />
              Enable pointer &amp; scroll parallax depth
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            {(
              [
                { id: 'alpine-mountains', label: 'Alpine Mountains' },
                { id: 'misty-forest', label: 'Misty Forest' },
                { id: 'aurora-peaks', label: 'Aurora Peaks' },
                { id: 'coastal-horizon', label: 'Coastal Horizon' },
                { id: 'none', label: 'Solid / Minimal' },
              ] as Array<{ id: BackgroundIllustrationId; label: string }>
            ).map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => updateSettings({ backgroundIllustration: bg.id })}
                className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                  settings.backgroundIllustration === bg.id
                    ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)] font-semibold'
                    : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
                }`}
              >
                {bg.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {THEME_PRESETS.map((th) => {
            const active = settings.colorModeChoice === 'theme' && settings.themeId === th.id;
            return (
              <button
                key={th.id}
                type="button"
                onClick={() =>
                  updateSettings({
                    themeId: th.id as ThemeId,
                    colorMode: th.mode,
                    colorModeChoice: 'theme',
                  })
                }
                className={`p-3 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-[var(--cadence-accent)] ring-2 ring-[var(--cadence-accent)]/30'
                    : 'border-[var(--cadence-border)] hover:opacity-90'
                }`}
                style={{ backgroundColor: th.bg, color: th.text }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="w-4 h-4 rounded-full border border-black/10"
                    style={{ backgroundColor: th.accent }}
                  />
                  <span className="text-[10px] opacity-75 uppercase">{th.mode}</span>
                </div>
                <div className="text-xs font-semibold truncate">{th.name}</div>
              </button>
            );
          })}
        </div>

        {settings.themeId === 'custom' && (
          <div className="p-4 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            {(
              [
                { key: 'bg', label: 'Background' },
                { key: 'surface', label: 'Card Surface' },
                { key: 'text', label: 'Text Color' },
                { key: 'accent', label: 'Accent Color' },
                { key: 'calendarTint', label: 'Calendar Tint' },
              ] as const
            ).map((f) => (
              <label key={f.key} className="space-y-1">
                <span className="block text-[var(--cadence-text-muted)]">{f.label}</span>
                <input
                  type="color"
                  value={settings.customTheme[f.key]}
                  onChange={(e) =>
                    updateSettings({
                      customTheme: { ...settings.customTheme, [f.key]: e.target.value },
                      colorModeChoice: 'theme',
                    })
                  }
                  className="w-full h-9 rounded border border-[var(--cadence-border)] cursor-pointer"
                />
              </label>
            ))}
          </div>
        )}

        {/* Fine-grain Liquid Glass & Typography Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 text-xs">
          <div>
            <label className="block text-[var(--cadence-text-muted)] mb-1">
              Glass Opacity: <span className="font-mono-tabular">{settings.transparency}%</span>
            </label>
            <input
              type="range"
              min={45}
              max={98}
              value={settings.transparency}
              onChange={(e) => updateSettings({ transparency: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
          <div>
            <label className="block text-[var(--cadence-text-muted)] mb-1">
              Blur Intensity: <span className="font-mono-tabular">{settings.blurIntensity}px</span>
            </label>
            <input
              type="range"
              min={0}
              max={32}
              value={settings.blurIntensity}
              onChange={(e) => updateSettings({ blurIntensity: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
          <div>
            <label className="block text-[var(--cadence-text-muted)] mb-1">
              Border Radius: <span className="font-mono-tabular">{settings.borderRadius}px</span>
            </label>
            <input
              type="range"
              min={6}
              max={24}
              value={settings.borderRadius}
              onChange={(e) => updateSettings({ borderRadius: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
          <div>
            <label htmlFor="settings-text-font" className="block text-[var(--cadence-text-muted)] mb-1">
              Text Font Family
            </label>
            <select
              id="settings-text-font"
              aria-label="Text font family"
              value={settings.fontFamily}
              onChange={(e) =>
                updateSettings({ fontFamily: e.target.value as AppSettings['fontFamily'] })
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="arial">Arial / Arial Bold</option>
              <option value="dm-sans">DM Sans</option>
              <option value="plus-jakarta">Plus Jakarta Sans</option>
              <option value="fraunces">Fraunces Editorial</option>
              <option value="jetbrains-mono">JetBrains Mono</option>
            </select>
          </div>
          <div>
            <label htmlFor="settings-number-font" className="block text-[var(--cadence-text-muted)] mb-1">
              Numbers Font (Clocks, Timers &amp; Stats)
            </label>
            <select
              id="settings-number-font"
              aria-label="Numbers font family"
              value={settings.numberFontFamily ?? 'arial'}
              onChange={(e) =>
                updateSettings({
                  numberFontFamily: e.target.value as NumberFontFamilyChoice,
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="arial">Arial / Arial Bold</option>
              <option value="jetbrains-mono">JetBrains Mono</option>
              <option value="plus-jakarta">Plus Jakarta Sans</option>
              <option value="dm-sans">DM Sans</option>
              <option value="fraunces">Fraunces Editorial</option>
              <option value="match">Match Text Font</option>
            </select>
          </div>
          <div>
            <label className="block text-[var(--cadence-text-muted)] mb-1">
              Base Font Size: <span className="font-mono-tabular">{settings.fontSize}px</span>
            </label>
            <input
              type="range"
              min={13}
              max={18}
              value={settings.fontSize}
              onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)]/60 border border-[var(--cadence-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[var(--cadence-text-muted)]">
            Live Typography Sample
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-bold">Heading &amp; Text Sample</span>
            <span className="font-mono-tabular text-sm font-bold text-[var(--cadence-accent)]">
              09:45:12 · 25:00 · 84% · 12.5h
            </span>
          </div>
        </div>
      </section>

      {/* Calendar, Audio, Notifications, Accessibility */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="glass-panel p-5 space-y-3 text-xs">
          <h3 className="font-display text-sm font-semibold">Calendar &amp; Profile</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Your Name</label>
              <input
                type="text"
                value={settings.userName}
                onChange={(e) => updateSettings({ userName: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Week Starts On</label>
              <select
                value={settings.firstDayOfWeek}
                onChange={(e) => updateSettings({ firstDayOfWeek: Number(e.target.value) as 0 | 1 })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value={1}>Monday</option>
                <option value={0}>Sunday</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Time Format</label>
              <select
                value={settings.timeFormat}
                onChange={(e) => updateSettings({ timeFormat: e.target.value as '12h' | '24h' })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="24h">24-hour</option>
                <option value="12h">12-hour</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Default Duration</label>
              <input
                type="number"
                min={15}
                max={180}
                step={15}
                value={settings.defaultEventDuration}
                onChange={(e) => updateSettings({ defaultEventDuration: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showWeekends}
              onChange={(e) => updateSettings({ showWeekends: e.target.checked })}
            />
            Show weekends in Calendar grids
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showWeatherWidget}
              onChange={(e) => updateSettings({ showWeatherWidget: e.target.checked })}
            />
            Show local context on Home dashboard
          </label>
        </section>

        <section className="glass-panel p-5 space-y-3 text-xs">
          <h3 className="font-display text-sm font-semibold">Notifications &amp; Accessibility</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Quiet Hours Start</label>
              <input
                type="time"
                value={settings.quietHoursStart}
                onChange={(e) => updateSettings({ quietHoursStart: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[var(--cadence-text-muted)] mb-1">Quiet Hours End</label>
              <input
                type="time"
                value={settings.quietHoursEnd}
                onChange={(e) => updateSettings({ quietHoursEnd: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.doNotDisturb}
              onChange={(e) => updateSettings({ doNotDisturb: e.target.checked })}
            />
            Do Not Disturb mode (mute notification chimes)
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
            />
            Reduced motion (disable animations)
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={(e) => updateSettings({ highContrast: e.target.checked })}
            />
            High contrast borders
          </label>
        </section>
      </div>

      {/* Category Colors Customization */}
      <section className="glass-panel p-5 space-y-3">
        <h3 className="font-display text-sm font-semibold">Subject &amp; Category Colors</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 text-xs">
          {activeWorkspace.categories.map((cat) => (
            <label
              key={cat.id}
              className="flex items-center justify-between gap-2 p-2 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/40"
            >
              <span className="truncate">{cat.label}</span>
              <input
                type="color"
                value={cat.color}
                onChange={(e) =>
                  mutateWorkspace((ws) => ({
                    ...ws,
                    categories: ws.categories.map((c) =>
                      c.id === cat.id ? { ...c, color: e.target.value } : c
                    ),
                  }))
                }
                className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer shrink-0"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Data Backup & Sync */}
      <section className="glass-panel p-5 space-y-3">
        <h3 className="font-display text-sm font-semibold">Data Backup, Export &amp; Reset</h3>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJSON}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" /> Export Full Workspace (.json)
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--cadence-border)] text-xs font-medium hover:bg-[var(--cadence-surface-muted)]"
          >
            <Upload className="w-3.5 h-3.5" /> Restore Backup (.json)
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleImportJSON} className="hidden" />
          <button
            type="button"
            onClick={resetWorkspaceData}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-500/30 text-red-500 text-xs font-medium hover:bg-red-500/10"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Workspace Data
          </button>
        </div>
        {importMsg && <p className="text-xs text-emerald-600 dark:text-emerald-400">{importMsg}</p>}
      </section>
    </div>
  );
};
