import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  expandRecurringEvents,
  formatTimeDisplay,
  getWeekDates,
  parseDateKey,
  toDateKey,
} from '../utils/calendarMath';

export const TimetableView: React.FC = () => {
  const { activeWorkspace, selectedDate, settings, openNewEventModal, openEditEventModal } = useApp();
  const weekDates = useMemo(
    () => getWeekDates(selectedDate || toDateKey(new Date()), settings.firstDayOfWeek),
    [selectedDate, settings.firstDayOfWeek]
  );

  const weekEvents = useMemo(
    () => expandRecurringEvents(activeWorkspace.events, weekDates[0], weekDates[6]),
    [activeWorkspace.events, weekDates]
  );

  const timeBlocks = [
    { label: 'Morning (06:00–12:00)', minStart: 360, maxEnd: 720, defaultStart: '08:30', defaultEnd: '10:00' },
    { label: 'Afternoon (12:00–17:00)', minStart: 720, maxEnd: 1020, defaultStart: '14:00', defaultEnd: '15:30' },
    { label: 'Evening (17:00–22:30)', minStart: 1020, maxEnd: 1440, defaultStart: '18:30', defaultEnd: '20:00' },
  ];

  const toMins = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold">Structured Weekly Timetable</h2>
          <p className="text-xs text-[var(--cadence-text-muted)]">
            {weekDates[0]} to {weekDates[6]} · Click any block to edit or add a recurring weekly class.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openNewEventModal({ recurrence: 'weekly', category: 'school-classes' })}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Add Weekly Class
        </button>
      </div>

      <div className="glass-panel p-4 overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--cadence-border)]">
              <th className="py-2.5 px-2 text-left font-medium text-[var(--cadence-text-muted)] w-36">
                Time Block
              </th>
              {weekDates.map((dk) => (
                <th key={dk} className="py-2.5 px-2 text-left font-semibold">
                  {parseDateKey(dk).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--cadence-border)]">
            {timeBlocks.map((tb) => (
              <tr key={tb.label} className="align-top">
                <td className="py-3 px-2 font-medium text-[var(--cadence-text-muted)]">
                  {tb.label}
                </td>
                {weekDates.map((dk) => {
                  const cellEvents = weekEvents.filter((ev) => {
                    if (ev.date !== dk) return false;
                    const s = toMins(ev.startTime);
                    return s >= tb.minStart && s < tb.maxEnd;
                  });
                  return (
                    <td key={dk} className="py-2 px-1.5 min-w-[110px]">
                      <div className="space-y-1.5">
                        {cellEvents.map((ev) => {
                          const cat = activeWorkspace.categories.find((c) => c.id === ev.category);
                          const color = ev.color || cat?.color || '#2563eb';
                          return (
                            <button
                              key={ev.instanceId}
                              type="button"
                              onClick={() => {
                                const orig = activeWorkspace.events.find((x) => x.id === ev.sourceEventId);
                                if (orig) openEditEventModal(orig);
                              }}
                              className="w-full text-left p-2 rounded-lg border border-[var(--cadence-border)] hover:opacity-90 transition-opacity"
                              style={{ backgroundColor: `${color}1a` }}
                            >
                              <div className="font-medium truncate">{ev.title}</div>
                              <div className="font-mono-tabular text-[10px] text-[var(--cadence-text-muted)] mt-0.5">
                                {formatTimeDisplay(ev.startTime, settings.timeFormat)}
                              </div>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() =>
                            openNewEventModal({
                              date: dk,
                              startTime: tb.defaultStart,
                              endTime: tb.defaultEnd,
                              recurrence: 'weekly',
                            })
                          }
                          className="w-full py-1 rounded border border-dashed border-[var(--cadence-border)] text-[10px] text-[var(--cadence-text-muted)] hover:text-[var(--cadence-accent)] opacity-70 hover:opacity-100"
                        >
                          + Slot
                        </button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
