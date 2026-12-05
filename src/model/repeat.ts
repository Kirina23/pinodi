// Repeating tasks (1.2 step 5, table №11): every day, every week or every month, counted from the
// task's date. Completing a repeating task keeps a done copy in «Выполненные» (the photo stays in
// the gallery) and moves the task itself to its next date, so it never has to be made again.
// The next date is the first one after today: a daily task done late comes back tomorrow, not
// yesterday. Monthly keeps its day: 31 Jan → 28 Feb → 31 Mar. Pure and tested (tests/repeat.test.ts).
import { iso } from '../i18n/format';
import type { Repeat, Task } from './types';

type Repeating = Pick<Task, 'due' | 'repeat' | 'repeatDay'>;

function parts(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return { y, m: m - 1, d };
}

/** The day of the month a monthly task belongs to. */
export function anchorDay(task: Repeating) {
  return task.repeatDay && task.repeatDay >= 1 && task.repeatDay <= 31 ? task.repeatDay : parts(task.due).d;
}

/** The k-th date of the series (k = 0 is the task's own date). */
export function nthDate(task: Repeating, k: number): string {
  const { y, m, d } = parts(task.due);
  const repeat = task.repeat as Repeat;
  if (repeat === 'day') return iso(new Date(y, m, d + k, 12));
  if (repeat === 'week') return iso(new Date(y, m, d + 7 * k, 12));
  const first = new Date(y, m + k, 1, 12);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12).getDate();
  return iso(new Date(first.getFullYear(), first.getMonth(), Math.min(anchorDay(task), days), 12));
}

export function isRepeating(task: Pick<Task, 'due' | 'repeat'>) {
  return !!(task.repeat && task.due);
}

/** Steps that are certainly before `day`, so long overdue series are not walked one by one. */
function skip(task: Repeating, day: string) {
  const a = parts(task.due);
  const b = parts(day);
  if (task.repeat === 'month') return Math.max(0, (b.y - a.y) * 12 + (b.m - a.m) - 1);
  const days = Math.round((Date.UTC(b.y, b.m, b.d) - Date.UTC(a.y, a.m, a.d)) / 86_400_000);
  return Math.max(0, Math.floor(days / (task.repeat === 'week' ? 7 : 1)) - 1);
}

/** The next date after completing: the first one of the series that is after today. */
export function nextDue(task: Repeating, today: Date): string {
  const now = iso(today);
  for (let k = Math.max(1, skip(task, now)); k < 100_000; k++) {
    const next = nthDate(task, k);
    if (next > now) return next;
  }
  return task.due;
}

/** The dates of the series from `from` to `to` (both "YYYY-MM-DD", inclusive). */
export function datesBetween(task: Repeating, from: string, to: string): string[] {
  if (!task.due) return [];
  if (!task.repeat) return task.due >= from && task.due <= to ? [task.due] : [];
  const out: string[] = [];
  for (let k = skip(task, from); out.length < 400; k++) {
    const day = nthDate(task, k);
    if (day > to) break;
    if (day >= from && day >= task.due) out.push(day);
  }
  return out;
}

/** Does the task fall on this day (its own date or, for a repeating one, any later date of the series)? */
export function fallsOn(task: Repeating, day: string) {
  return datesBetween(task, day, day).length > 0;
}

/** The fields a repeating task keeps after its date is changed by hand: the new date is the new day of the month. */
export function withDue(due: string): Partial<Task> {
  return due ? { due, repeatDay: undefined } : { due: '', time: undefined, repeat: undefined, repeatDay: undefined, remind: undefined };
}

/** What completing a repeating task does: the done copy for «Выполненные», and the task moved on. */
export function completeRepeating(task: Task, today: Date, copyId: string, now: number): { copy: Task; patch: Partial<Task> } {
  const next = nextDue(task, today);
  const day = anchorDay(task);
  const copy: Task = { ...task, id: copyId, done: true, doneAt: now, repeat: undefined, repeatDay: undefined, remind: undefined };
  return { copy, patch: { due: next, repeatDay: task.repeat === 'month' && day > 28 ? day : undefined } };
}
