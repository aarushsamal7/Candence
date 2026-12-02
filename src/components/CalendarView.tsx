import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CalendarViewMode, CategoryId, StudyEvent } from '../types';
import {
  addDays,
  calculateAvailableStudyMinutes,
  detectConflicts,
  expandRecurringEvents,
  exportEventsToICS,
  findFreeSlots,
  formatMinutesToHHMM,
  formatTimeDisplay,
  getMonthGrid,
  getWeekDates,
  parseDateKey,
  parseICSImport,
  parseTimeToMinutes,
  toDateKey,
} from '../utils/calendarMath';

const VIEW_MODES: Array<{ id: CalendarViewMode; label: string }> = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
  { id: 'academic', label: 'Academic' },
  { id: 'examination', label: 'Examination' },
  { id: 'subject', label: 'Subject-wise' },
  { id: 'timetable', label: 'Timetable' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'gantt', label: 'Gantt' },
  { id: 'semester', label: 'Semester' },
  { id: 'custom', label: 'Custom Range' },
];

export const CalendarView: React.FC = () => {
  const {
    activeWorkspace,
    calendarMode,
    setCalendarMode,
    selectedDate,
    setSelectedDate,
    settings,
    openNewEventModal,
    openEditEventModal,
    upsertEvent,
    mutateWorkspace,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'academic' | 'personal'>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'all'>('all');
  const [customStart, setCustomStart] = useState(selectedDate);
  const [customEnd, setCustomEnd] = useState(addDays(selectedDate, 10));
  const [draggingEventId, setDraggingEventId] = useState<string | null>(null);
  const [holidayModalOpen, setHolidayModalOpen] = useState(false);
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayDate, setNewHolidayDate] = useState(selectedDate);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const todayKey = toDateKey(new Date());
  const anchorDate = parseDateKey(selectedDate);

  // Determine active date range for current view
  const { rangeStart, rangeEnd } = useMemo(() => {
    if (calendarMode === 'daily' || calendarMode === 'timeline') {
      return { rangeStart: selectedDate, rangeEnd: selectedDate };
    }
    if (calendarMode === 'weekly' || calendarMode === 'timetable') {
      const w = getWeekDates(selectedDate, settings.firstDayOfWeek);
      return { rangeStart: w[0], rangeEnd: w[6] };
    }
    if (calendarMode === 'monthly') {
      const grid = getMonthGrid(anchorDate.getFullYear(), anchorDate.getMonth(), settings.firstDayOfWeek);
      return { rangeStart: grid[0], rangeEnd: grid[grid.length - 1] };
    }
    if (calendarMode === 'yearly') {
      const y = anchorDate.getFullYear();
      return { rangeStart: `${y}-01-01`, rangeEnd: `${y}-12-31` };
    }
    if (calendarMode === 'semester' || calendarMode === 'academic') {
      return {
        rangeStart: addDays(selectedDate, -14),
        rangeEnd: addDays(selectedDate, 45),
      };
    }
    if (calendarMode === 'custom') {
      return {
        rangeStart: customStart <= customEnd ? customStart : customEnd,
        rangeEnd: customStart <= customEnd ? customEnd : customStart,
      };
    }
    return { rangeStart: addDays(selectedDate, -3), rangeEnd: addDays(selectedDate, 30) };
  }, [calendarMode, selectedDate, anchorDate, settings.firstDayOfWeek, customStart, customEnd]);

  const expandedEvents = useMemo(() => {
    let list = expandRecurringEvents(activeWorkspace.events, rangeStart, rangeEnd);
    if (scopeFilter !== 'all') {
      list = list.filter((e) => e.calendarScope === scopeFilter);
    }
    if (calendarMode === 'academic') {
      list = list.filter((e) => e.calendarScope === 'academic');
    }
    if (calendarMode === 'examination') {
      list = list.filter((e) => e.category === 'examinations' || e.category === 'mock-tests');
    }
    if (categoryFilter !== 'all') {
      list = list.filter((e) => e.category === categoryFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q)
      );
    }
    if (!settings.showWeekends) {
      list = list.filter((e) => {
        const dow = parseDateKey(e.date).getDay();
        return dow !== 0 && dow !== 6;
      });
    }
    return list;
  }, [
    activeWorkspace.events,
    rangeStart,
    rangeEnd,
    scopeFilter,
    calendarMode,
    categoryFilter,
    searchQuery,
    settings.showWeekends,
  ]);

  const conflicts = useMemo(() => detectConflicts(expandedEvents), [expandedEvents]);
  const conflictEventIds = useMemo(() => {
    const s = new Set<string>();
    conflicts.forEach((c) => {
      s.add(c.eventAId);
      s.add(c.eventBId);
    });
    return s;
  }, [conflicts]);

  const selectedDayEvents = useMemo(
    () => expandedEvents.filter((e) => e.date === selectedDate),
    [expandedEvents, selectedDate]
  );

  const freeSlotsToday = useMemo(
    () => findFreeSlots(selectedDayEvents, '06:00', '22:30', 30),
    [selectedDayEvents]
  );
  const availableStudyMins = useMemo(
    () => calculateAvailableStudyMinutes(selectedDayEvents, '06:00', '22:30'),
    [selectedDayEvents]
  );

  const getCategoryColor = (ev: StudyEvent) =>
    ev.color || activeWorkspace.categories.find((c) => c.id === ev.category)?.color || '#2563eb';

  const stepNavigation = (dir: -1 | 1) => {
    if (calendarMode === 'daily' || calendarMode === 'timeline') {
      setSelectedDate(addDays(selectedDate, dir));
    } else if (calendarMode === 'weekly' || calendarMode === 'timetable') {
      setSelectedDate(addDays(selectedDate, dir * 7));
    } else if (calendarMode === 'monthly') {
      const d = parseDateKey(selectedDate);
      d.setMonth(d.getMonth() + dir);
      setSelectedDate(toDateKey(d));
    } else if (calendarMode === 'yearly') {
      const d = parseDateKey(selectedDate);
      d.setFullYear(d.getFullYear() + dir);
      setSelectedDate(toDateKey(d));
    } else {
      setSelectedDate(addDays(selectedDate, dir * 7));
    }
  };

  const handleDropOnDate = (targetDate: string, targetStartHHMM?: string) => {
    if (!draggingEventId) return;
    const orig = activeWorkspace.events.find((e) => e.id === draggingEventId);
    if (!orig) return;
    const dur = Math.max(15, parseTimeToMinutes(orig.endTime) - parseTimeToMinutes(orig.startTime));
    const startTime = targetStartHHMM ?? orig.startTime;
    const endTime = formatMinutesToHHMM(parseTimeToMinutes(startTime) + dur);
    upsertEvent({ ...orig, date: targetDate, startTime, endTime });
    setDraggingEventId(null);
  };

  const handleResizeDuration = (sourceEventId: string, deltaMins: number) => {
    const orig = activeWorkspace.events.find((e) => e.id === sourceEventId);
    if (!orig) return;
    const startMin = parseTimeToMinutes(orig.startTime);
    const endMin = Math.max(startMin + 15, parseTimeToMinutes(orig.endTime) + deltaMins);
    upsertEvent({ ...orig, endTime: formatMinutesToHHMM(endMin) });
  };

  const handleExportICS = () => {
    const ics = exportEventsToICS(activeWorkspace.events);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-study-calendar-${todayKey}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportICS = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseICSImport(text);
    parsed.forEach((p, idx) => {
      upsertEvent({
        id: `ics-${Date.now()}-${idx}`,
        title: p.title || 'Imported Event',
        description: p.description || '',
        category: p.category || 'other',
        calendarScope: 'academic',
        date: p.date || selectedDate,
        startTime: p.startTime || '09:00',
        endTime: p.endTime || '10:00',
        priority: 'medium',
        recurrence: 'none',
        reminderMinutes: 15,
        completed: false,
        location: p.location || '',
        link: '',
        notes: '',
        subtasks: [],
        attachments: [],
        createdAt: new Date().toISOString(),
      });
    });
    e.target.value = '';
  };

  const hours = Array.from({ length: 17 }, (_, i) => i + 6); // 06:00 .. 22:00
  const weekDates = getWeekDates(selectedDate, settings.firstDayOfWeek).filter((d) => {
    if (settings.showWeekends) return true;
    const dow = parseDateKey(d).getDay();
    return dow !== 0 && dow !== 6;
  });

  const renderEventCard = (ev: (typeof expandedEvents)[number], compact = false) => {
    const color = getCategoryColor(ev);
    const hasConflict = conflictEventIds.has(ev.id);
    return (
      <div
        key={ev.instanceId}
        draggable={ev.recurrence === 'none'}
        onDragStart={() => setDraggingEventId(ev.sourceEventId)}
        className={`group rounded-lg border px-2.5 py-1.5 text-xs transition-all cursor-pointer ${
          hasConflict ? 'border-amber-500 ring-1 ring-amber-500/40' : 'border-[var(--cadence-border)]'
        }`}
        style={{ backgroundColor: `${color}18` }}
        onClick={() => {
          const orig = activeWorkspace.events.find((x) => x.id === ev.sourceEventId);
          if (orig) openEditEventModal(orig);
        }}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
          <span className={`font-medium truncate ${ev.completed ? 'line-through opacity-60' : ''}`}>
            {ev.title}
          </span>
        </div>
        <div className="flex items-center justify-between gap-1 mt-0.5">
          <div className="font-mono-tabular text-[10px] text-[var(--cadence-text-muted)] truncate">
            {formatTimeDisplay(ev.startTime, settings.timeFormat)} –{' '}
            {formatTimeDisplay(ev.endTime, settings.timeFormat)}
            {ev.location ? ` · ${ev.location}` : ''}
          </div>
          {!compact && (
            <div
              className="hidden group-hover:flex items-center gap-0.5 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                title="Shorten 15m"
                onClick={() => handleResizeDuration(ev.sourceEventId, -15)}
                className="px-1 rounded hover:bg-black/10 dark:hover:bg-white/10 text-[10px]"
              >
                -15m
              </button>
              <button
                type="button"
                title="Extend 15m"
                onClick={() => handleResizeDuration(ev.sourceEventId, 15)}
                className="px-1 rounded hover:bg-black/10 dark:hover:bg-white/10 text-[10px]"
              >
                +15m
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Calendar Header & Controls */}
      <div className="glass-panel p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepNavigation(-1)}
              aria-label="Previous period"
              className="p-2 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs font-medium hover:bg-[var(--cadence-surface-muted)]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepNavigation(1)}
              aria-label="Next period"
              className="p-2 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <h2 className="font-display text-base sm:text-lg font-semibold ml-1">
              {anchorDate.toLocaleDateString(undefined, {
                month: 'long',
                year: 'numeric',
                ...(calendarMode === 'daily' ? { day: 'numeric', weekday: 'short' } : {}),
              })}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setHolidayModalOpen((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
            >
              Holidays &amp; Terms
            </button>
            <button
              type="button"
              onClick={handleExportICS}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
            >
              <Download className="w-3.5 h-3.5" /> Export .ics
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs hover:bg-[var(--cadence-surface-muted)]"
            >
              <Upload className="w-3.5 h-3.5" /> Import .ics
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".ics,text/calendar"
              onChange={handleImportICS}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => openNewEventModal({ date: selectedDate })}
              className="flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Add Event
            </button>
          </div>
        </div>

        {/* All 13 Calendar View Mode Switcher */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {VIEW_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setCalendarMode(m.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                calendarMode === m.id
                  ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]'
                  : 'text-[var(--cadence-text-muted)] hover:bg-[var(--cadence-surface-muted)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Filters & Free-Time Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--cadence-border)]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--cadence-text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search calendar..."
                aria-label="Search calendar events"
                className="pl-8 pr-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
              />
            </div>

            <select
              aria-label="Filter calendar scope"
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as 'all' | 'academic' | 'personal')}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
            >
              <option value="all">All Calendars</option>
              <option value="academic">Academic Only</option>
              <option value="personal">Personal Only</option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CategoryId | 'all')}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
            >
              <option value="all">All Categories</option>
              {activeWorkspace.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            {calendarMode === 'custom' && (
              <div className="flex items-center gap-1.5 text-xs">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="px-2 py-1 rounded border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]"
                />
                <span>to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="px-2 py-1 rounded border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs text-[var(--cadence-text-muted)]">
            <span className="font-mono-tabular">
              <Clock className="w-3.5 h-3.5 inline mr-1" />
              Available on {selectedDate}: {(availableStudyMins / 60).toFixed(1)}h ({freeSlotsToday.length} free slots)
            </span>
            {conflicts.length > 0 && (
              <span className="text-amber-600 dark:text-amber-400 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
                {conflicts.length} conflict(s)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Holidays & Academic Terms Drawer */}
      {holidayModalOpen && (
        <div className="glass-panel p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h3 className="text-xs font-semibold">Manage Holidays ({activeWorkspace.holidays.length})</h3>
            <div className="flex gap-2">
              <input
                type="date"
                value={newHolidayDate}
                onChange={(e) => setNewHolidayDate(e.target.value)}
                className="px-2 py-1 rounded bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
              />
              <input
                type="text"
                value={newHolidayName}
                onChange={(e) => setNewHolidayName(e.target.value)}
                placeholder="Holiday name..."
                className="flex-1 px-2.5 py-1 rounded bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newHolidayName.trim()) return;
                  mutateWorkspace((ws) => ({
                    ...ws,
                    holidays: [
                      ...ws.holidays,
                      { id: `hol-${Date.now()}`, date: newHolidayDate, name: newHolidayName.trim() },
                    ],
                  }));
                  setNewHolidayName('');
                }}
                className="px-3 py-1 rounded bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs"
              >
                Add
              </button>
            </div>
            <ul className="space-y-1 text-xs">
              {activeWorkspace.holidays.map((h) => (
                <li key={h.id} className="flex justify-between py-1 border-b border-[var(--cadence-border)]">
                  <span>{h.name}</span>
                  <span className="font-mono-tabular text-[var(--cadence-text-muted)]">{h.date}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="text-xs font-semibold">Academic Terms ({settings.academicYearLabel})</h3>
            <ul className="space-y-1.5 text-xs">
              {activeWorkspace.terms.map((t) => (
                <li key={t.id} className="p-2 rounded-lg bg-[var(--cadence-surface-muted)] flex justify-between">
                  <span className="font-medium">{t.name}</span>
                  <span className="font-mono-tabular text-[var(--cadence-text-muted)]">
                    {t.startDate} → {t.endDate}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* VIEWPORT BY CALENDAR MODE */}
      {(calendarMode === 'daily' || calendarMode === 'timeline') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 glass-panel p-4 space-y-1">
            {hours.map((hr) => {
              const hhmm = `${String(hr).padStart(2, '0')}:00`;
              const slotEvents = selectedDayEvents.filter(
                (e) => Math.floor(parseTimeToMinutes(e.startTime) / 60) === hr
              );
              return (
                <div
                  key={hr}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnDate(selectedDate, hhmm)}
                  className="flex items-start gap-3 py-2 border-b border-[var(--cadence-border)] min-h-[54px]"
                >
                  <button
                    type="button"
                    onClick={() => openNewEventModal({ date: selectedDate, startTime: hhmm, endTime: `${String(hr + 1).padStart(2, '0')}:00` })}
                    className="w-16 shrink-0 font-mono-tabular text-xs text-[var(--cadence-text-muted)] hover:text-[var(--cadence-accent)] text-left"
                  >
                    {formatTimeDisplay(hhmm, settings.timeFormat)}
                  </button>
                  <div className="flex-1 space-y-1.5">
                    {slotEvents.map((ev) => renderEventCard(ev))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="glass-panel p-4 space-y-4">
            <div>
              <h3 className="font-display text-sm font-semibold">Free Study Windows</h3>
              <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
                Click a free slot to schedule a study block immediately.
              </p>
            </div>
            <ul className="space-y-2">
              {freeSlotsToday.map((slot, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() =>
                      openNewEventModal({
                        date: selectedDate,
                        startTime: slot.startTime,
                        endTime: formatMinutesToHHMM(
                          Math.min(
                            parseTimeToMinutes(slot.endTime),
                            parseTimeToMinutes(slot.startTime) + settings.defaultEventDuration
                          )
                        ),
                      })
                    }
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-dashed border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] text-xs"
                  >
                    <span className="font-mono-tabular">
                      {formatTimeDisplay(slot.startTime, settings.timeFormat)} –{' '}
                      {formatTimeDisplay(slot.endTime, settings.timeFormat)}
                    </span>
                    <span className="text-[var(--cadence-accent)] font-medium">
                      {slot.durationMinutes}m free
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {(calendarMode === 'weekly' || calendarMode === 'timetable') && (
        <div className="glass-panel p-4 overflow-x-auto">
          <div className="min-w-[780px] grid grid-cols-7 gap-2">
            {weekDates.map((dKey) => {
              const dObj = parseDateKey(dKey);
              const isToday = dKey === todayKey;
              const isSelected = dKey === selectedDate;
              const dayEvents = expandedEvents.filter((e) => e.date === dKey);
              const holiday = activeWorkspace.holidays.find((h) => h.date === dKey);
              return (
                <div
                  key={dKey}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnDate(dKey)}
                  className={`rounded-xl border p-2.5 min-h-[380px] flex flex-col gap-2 ${
                    isSelected
                      ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]/30'
                      : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDate(dKey)}
                    className="flex items-center justify-between text-left pb-1.5 border-b border-[var(--cadence-border)]"
                  >
                    <span className="text-xs font-medium">
                      {dObj.toLocaleDateString(undefined, { weekday: 'short' })}
                    </span>
                    <span
                      className={`font-mono-tabular text-xs px-1.5 py-0.5 rounded ${
                        isToday ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-bold' : ''
                      }`}
                    >
                      {dObj.getDate()}
                    </span>
                  </button>
                  {holiday && (
                    <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 px-1">
                      Holiday: {holiday.name}
                    </div>
                  )}
                  <div className="space-y-1.5 flex-1">
                    {dayEvents.map((ev) => renderEventCard(ev))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewEventModal({ date: dKey })}
                    className="text-[11px] text-[var(--cadence-text-muted)] hover:text-[var(--cadence-accent)] py-1 text-center"
                  >
                    + Add block
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {calendarMode === 'monthly' && (
        <div className="glass-panel p-4">
          <div className="grid grid-cols-7 gap-1.5 mb-2 text-center text-xs font-medium text-[var(--cadence-text-muted)]">
            {(settings.firstDayOfWeek === 1
              ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
              : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
            ).map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {getMonthGrid(anchorDate.getFullYear(), anchorDate.getMonth(), settings.firstDayOfWeek).map(
              (dKey) => {
                const dObj = parseDateKey(dKey);
                const inMonth = dObj.getMonth() === anchorDate.getMonth();
                const dayEvs = expandedEvents.filter((e) => e.date === dKey);
                const isToday = dKey === todayKey;
                return (
                  <div
                    key={dKey}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnDate(dKey)}
                    className={`min-h-[104px] rounded-lg border p-1.5 flex flex-col gap-1 ${
                      inMonth ? 'border-[var(--cadence-border)]' : 'border-transparent opacity-45'
                    } ${dKey === selectedDate ? 'ring-1 ring-[var(--cadence-accent)]' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setSelectedDate(dKey)}
                        className={`font-mono-tabular text-xs w-6 h-6 rounded-full flex items-center justify-center ${
                          isToday ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-semibold' : ''
                        }`}
                      >
                        {dObj.getDate()}
                      </button>
                      <button
                        type="button"
                        aria-label={`Add event on ${dKey}`}
                        onClick={() => openNewEventModal({ date: dKey })}
                        className="text-xs opacity-40 hover:opacity-100"
                      >
                        +
                      </button>
                    </div>
                    <div className="space-y-1 overflow-hidden">
                      {dayEvs.slice(0, 3).map((ev) => renderEventCard(ev, true))}
                      {dayEvs.length > 3 && (
                        <div className="text-[10px] text-[var(--cadence-text-muted)] px-1">
                          +{dayEvs.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {calendarMode === 'yearly' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 12 }, (_, mIdx) => {
            const monthName = new Date(anchorDate.getFullYear(), mIdx, 1).toLocaleDateString(
              undefined,
              { month: 'long' }
            );
            const prefix = `${anchorDate.getFullYear()}-${String(mIdx + 1).padStart(2, '0')}`;
            const count = expandedEvents.filter((e) => e.date.startsWith(prefix)).length;
            return (
              <div key={mIdx} className="glass-panel p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(`${prefix}-01`);
                      setCalendarMode('monthly');
                    }}
                    className="font-display text-sm font-semibold hover:text-[var(--cadence-accent)]"
                  >
                    {monthName}
                  </button>
                  <span className="font-mono-tabular text-xs text-[var(--cadence-text-muted)]">
                    {count} events
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1 text-[10px] font-mono-tabular text-center">
                  {Array.from({ length: new Date(anchorDate.getFullYear(), mIdx + 1, 0).getDate() }, (_, d) => {
                    const dk = `${prefix}-${String(d + 1).padStart(2, '0')}`;
                    const has = expandedEvents.some((e) => e.date === dk);
                    return (
                      <button
                        key={dk}
                        type="button"
                        onClick={() => {
                          setSelectedDate(dk);
                          setCalendarMode('daily');
                        }}
                        className={`py-0.5 rounded ${
                          has ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]' : 'hover:bg-[var(--cadence-surface-muted)]'
                        }`}
                      >
                        {d + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(calendarMode === 'agenda' ||
        calendarMode === 'academic' ||
        calendarMode === 'examination' ||
        calendarMode === 'semester' ||
        calendarMode === 'custom') && (
        <div className="glass-panel p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold capitalize">
              {calendarMode} Schedule ({expandedEvents.length} events)
            </h3>
            <span className="font-mono-tabular text-xs text-[var(--cadence-text-muted)]">
              {rangeStart} → {rangeEnd}
            </span>
          </div>
          {expandedEvents.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--cadence-text-muted)]">
              No matching events in this view range.
            </div>
          ) : (
            <div className="divide-y divide-[var(--cadence-border)]">
              {expandedEvents.map((ev) => {
                const color = getCategoryColor(ev);
                const cat = activeWorkspace.categories.find((c) => c.id === ev.category);
                return (
                  <div
                    key={ev.instanceId}
                    className="py-2.5 flex items-center justify-between gap-4 hover:bg-[var(--cadence-surface-muted)]/40 px-2 rounded-lg"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            const orig = activeWorkspace.events.find((x) => x.id === ev.sourceEventId);
                            if (orig) openEditEventModal(orig);
                          }}
                          className="text-sm font-medium hover:underline text-left truncate block"
                        >
                          {ev.title}
                        </button>
                        <div className="text-xs text-[var(--cadence-text-muted)]">
                          {cat?.label} · {ev.priority} priority {ev.location ? `· ${ev.location}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono-tabular text-xs text-right shrink-0">
                      <div>{ev.date}</div>
                      <div className="text-[var(--cadence-text-muted)]">
                        {formatTimeDisplay(ev.startTime, settings.timeFormat)} –{' '}
                        {formatTimeDisplay(ev.endTime, settings.timeFormat)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {calendarMode === 'subject' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activeWorkspace.categories
            .filter((c) => expandedEvents.some((e) => e.category === c.id))
            .map((cat) => {
              const items = expandedEvents.filter((e) => e.category === cat.id);
              return (
                <div key={cat.id} className="glass-panel p-4 space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--cadence-border)]">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                      <h3 className="font-display text-sm font-semibold">{cat.label}</h3>
                    </div>
                    <span className="font-mono-tabular text-xs text-[var(--cadence-text-muted)]">
                      {items.length} sessions
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {items.map((ev) => renderEventCard(ev, true))}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {calendarMode === 'gantt' && (
        <div className="glass-panel p-4 overflow-x-auto space-y-3">
          <h3 className="font-display text-sm font-semibold">
            Gantt-Style Study &amp; Examination Planner ({weekDates[0]} – {weekDates[weekDates.length - 1]})
          </h3>
          <div className="min-w-[700px] space-y-2">
            <div className="grid grid-cols-8 gap-2 text-xs font-medium text-[var(--cadence-text-muted)] pb-1 border-b border-[var(--cadence-border)]">
              <div>Subject / Track</div>
              {weekDates.map((dk) => (
                <div key={dk} className="text-center font-mono-tabular">
                  {parseDateKey(dk).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}
                </div>
              ))}
            </div>
            {activeWorkspace.categories
              .filter((c) => c.isAcademic)
              .map((cat) => {
                const catEvents = expandedEvents.filter((e) => e.category === cat.id);
                if (catEvents.length === 0) return null;
                return (
                  <div key={cat.id} className="grid grid-cols-8 gap-2 items-center py-1.5 border-b border-[var(--cadence-border)]/50">
                    <div className="text-xs font-medium truncate pr-2">{cat.label}</div>
                    {weekDates.map((dk) => {
                      const dayHits = catEvents.filter((e) => e.date === dk);
                      return (
                        <div key={dk} className="min-h-[28px] flex flex-col gap-1">
                          {dayHits.map((ev) => (
                            <button
                              key={ev.instanceId}
                              type="button"
                              onClick={() => {
                                const orig = activeWorkspace.events.find((x) => x.id === ev.sourceEventId);
                                if (orig) openEditEventModal(orig);
                              }}
                              className="w-full px-1.5 py-1 rounded text-[10px] text-white truncate text-left"
                              style={{ backgroundColor: cat.color }}
                              title={`${ev.title} (${ev.startTime}-${ev.endTime})`}
                            >
                              {ev.startTime} {ev.title}
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};
