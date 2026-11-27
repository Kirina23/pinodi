// Tasks → the iPhone calendar, one way (Liza, 26.11.2026: «Из Pinodi в календарь», «день и время»).
//  • a task with a date becomes an event in the calendar the person chose;
//    with a time — an event of 30 minutes at that time, without — an all-day event;
//  • the task changes (title, note, date, time) → the event is updated;
//  • the task is done, deleted or loses its date → the event is removed;
//  • sync is turned off or another calendar is chosen → the old events are removed
//    (and made again in the new calendar).
// Examples (demo cards) never go to the calendar. The calendar is never read back:
// Pinodi only removes the events it made itself (they are listed in settings.calendar.links).
// Pure and tested (tests/calendarSync.test.ts); the iPhone part is src/calendar/calendar.ts.
import { t, type Lang } from '../i18n';
import type { CalendarSettings, Task } from './types';

export const EVENT_MINUTES = 30;
const TITLE_MAX = 120;
const NOTES_MAX = 2000;

export interface EventSpec {
  title: string;
  notes: string;
  allDay: boolean;
  /** Local time, ms. */
  start: number;
  end: number;
}

export type SyncOp =
  | { kind: 'create'; taskId: string; calendarId: string; spec: EventSpec; sig: string }
  | { kind: 'update'; taskId: string; calendarId: string; eventId: string; spec: EventSpec; sig: string }
  | { kind: 'delete'; taskId: string; eventId: string };

function oneLine(s: string) {
  return s.replace(/\s+/g, ' ').trim();
}

/** What the calendar shows for a task, or null if the task should not be in the calendar. */
export function eventSpec(task: Task, lang: Lang): EventSpec | null {
  if (task.demo || task.done || !task.due) return null;
  const [y, m, d] = task.due.split('-').map(Number);
  // A photo without a caption: the first line of the note, or «Задача с фото».
  const name = oneLine(task.title) || oneLine(task.note.split('\n')[0] ?? '') || t('calUntitled', undefined, lang);
  const title = name.length > TITLE_MAX ? `${name.slice(0, TITLE_MAX - 1).trimEnd()}…` : name;
  const notes = task.note.trim().slice(0, NOTES_MAX);
  if (task.time) {
    const [hh, mm] = task.time.split(':').map(Number);
    const start = new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
    return { title, notes, allDay: false, start, end: start + EVENT_MINUTES * 60_000 };
  }
  // All day: the whole of that day (EventKit keeps an all-day event on its date in any time zone).
  return { title, notes, allDay: true, start: new Date(y, m - 1, d, 0, 0, 0, 0).getTime(), end: new Date(y, m - 1, d, 23, 59, 0, 0).getTime() };
}

/** Changes when anything the event shows changes. */
export function specSig(spec: EventSpec) {
  return JSON.stringify([spec.title, spec.notes, spec.allDay, spec.start, spec.end]);
}

/** function planSync(): what to do in the calendar so it matches the tasks. */
export function planSync(tasks: Task[], cal: CalendarSettings | undefined, lang: Lang): SyncOp[] {
  if (!cal) return [];
  const ops: SyncOp[] = [];
  const on = cal.on && !!cal.calendarId;
  const byId = new Map(tasks.map((x) => [x.id, x]));
  const kept = new Set<string>();

  if (on) {
    for (const task of tasks) {
      const spec = eventSpec(task, lang);
      if (!spec) continue;
      const sig = specSig(spec);
      const link = cal.links[task.id];
      if (link && link.calendarId === cal.calendarId) {
        kept.add(task.id);
        if (link.sig !== sig) ops.push({ kind: 'update', taskId: task.id, calendarId: cal.calendarId, eventId: link.eventId, spec, sig });
      } else {
        // New, or it was in another calendar (that event is removed below).
        ops.push({ kind: 'create', taskId: task.id, calendarId: cal.calendarId, spec, sig });
      }
    }
  }

  // Removals first, so a task moved to another calendar never shows twice.
  const removals: SyncOp[] = [];
  for (const [taskId, link] of Object.entries(cal.links)) {
    if (kept.has(taskId)) continue;
    const task = byId.get(taskId);
    const stillWanted = on && task && eventSpec(task, lang) && link.calendarId === cal.calendarId;
    if (!stillWanted) removals.push({ kind: 'delete', taskId, eventId: link.eventId });
  }
  return [...removals, ...ops];
}

/** How many tasks are in the calendar right now. */
export function syncedCount(cal: CalendarSettings | undefined) {
  return cal?.on ? Object.values(cal.links).filter((l) => l.calendarId === cal.calendarId).length : 0;
}
