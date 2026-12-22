import React, { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { getCenterById } from '@meridian/shared';
import { useApp } from '@/context/AppContext';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { cn, formatDateShort, formatTimeShort } from '@/lib/utils';

type CalView = 'day' | 'week' | 'month' | 'year';

export function SchedulePage() {
  const { bootstrap } = useApp();
  const [view, setView] = useState<CalView>('month');
  const [cursor, setCursor] = useState(new Date());

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const shift = (dir: number) => {
    const next = new Date(cursor);
    if (view === 'year') next.setFullYear(next.getFullYear() + dir);
    else if (view === 'month') next.setMonth(next.getMonth() + dir);
    else if (view === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setCursor(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Timetable</span>
          <h1 className="mt-1 font-display text-3xl font-semibold">Schedule &amp; Paper Dates</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
            {(['day', 'week', 'month', 'year'] as CalView[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={cn(
                  'rounded-full px-3 py-1 capitalize font-medium transition',
                  view === v ? 'bg-black text-white dark:bg-[#53F2C4] dark:text-[#071916]' : 'text-[var(--ink-muted)]'
                )}
              >
                {v}
              </button>
            ))}
          </div>
          <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label="Previous"><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>Today</Button>
          <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label="Next"><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-5">
          <CalendarDays className="h-4 w-4 text-[#2563EB] dark:text-[#53F2C4]" />
          <h2 className="font-display text-lg font-semibold">{view === 'year' ? year : monthLabel}</h2>
        </div>

        {view === 'month' ? (
          <div className="grid grid-cols-7 gap-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-center font-mono text-[10px] uppercase text-[var(--ink-muted)] py-1">{d}</div>
            ))}
            {Array.from({ length: firstDay }).map((_, i) => <div key={`pad-${i}`} />)}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const isToday = day === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
              const dayEvents = bootstrap.events.filter((e) => {
                const ed = new Date(e.startsAt);
                return ed.getDate() === day && ed.getMonth() === month && ed.getFullYear() === year;
              });
              return (
                <div
                  key={day}
                  className={cn(
                    'min-h-[82px] rounded-xl border p-2 text-xs transition',
                    isToday ? 'border-[#2563EB] bg-blue-50/40 dark:border-[#53F2C4] dark:bg-[#143338]/40' : 'border-[var(--border)] bg-[var(--surface-muted)]/30'
                  )}
                >
                  <div className="font-mono text-[11px] font-semibold">{day}</div>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div key={ev.id} className="truncate rounded-md bg-[#76FB91]/25 px-1.5 py-0.5 text-[10px] font-medium">
                        {ev.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {bootstrap.events.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)] py-8 text-center">No events scheduled for this view yet.</p>
            ) : (
              bootstrap.events.map((ev) => (
                <div key={ev.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] p-4">
                  <div>
                    <Badge tone={ev.category === 'PAPER' ? 'amber' : 'blue'}>{ev.category}</Badge>
                    <div className="mt-1 text-sm font-semibold">{ev.title}</div>
                    <div className="mt-0.5 text-xs text-[var(--ink-muted)] inline-flex items-center gap-2">
                      <span>{formatDateShort(ev.startsAt)} · {formatTimeShort(ev.startsAt)}</span>
                      {ev.centerId && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {getCenterById(ev.centerId)?.city || ev.centerId}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge tone="neutral">{ev.batchYear || 'All'}</Badge>
                </div>
              ))
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
