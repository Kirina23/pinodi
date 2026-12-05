// 1.2 step 5: repeating tasks and per-task reminders.
import assert from 'node:assert/strict';
import { anchorDay, completeRepeating, datesBetween, fallsOn, isRepeating, nextDue, nthDate, withDue } from '../src/model/repeat';
import { planReminders, taskStart, DEFAULT_NOTIFY } from '../src/model/reminders';
import { cardSubtitle, normaliseData } from '../src/model/logic';
import type { AppData, Task } from '../src/model/types';
import { done, test } from './_t';

const task = (due: string, repeat?: Task['repeat'], extra: Partial<Task> = {}): Task => ({ id: 'r', title: 'Аренда', note: '', due, listId: '', done: false, size: 1, cover: null, files: [], createdAt: 1, repeat, ...extra });
const day = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 10); };

test('the series: every day, every week, every month (keeping the day)', () => {
  assert.equal(nthDate(task('2026-12-30', 'day'), 3), '2027-01-02');
  assert.equal(nthDate(task('2026-12-03', 'week'), 2), '2026-12-17');
  const m = task('2027-01-31', 'month');
  assert.deepEqual([1, 2, 3, 12].map((k) => nthDate(m, k)), ['2027-02-28', '2027-03-31', '2027-04-30', '2028-01-31']);
  assert.equal(nthDate(task('2028-01-31', 'month'), 1), '2028-02-29', 'leap year');
  assert.equal(anchorDay(task('2027-02-28', 'month', { repeatDay: 31 })), 31);
});

test('completing: the next date is the first one after today', () => {
  assert.equal(nextDue(task('2026-12-03', 'day'), day('2026-12-03')), '2026-12-04', 'done on the day');
  assert.equal(nextDue(task('2026-12-01', 'day'), day('2026-12-03')), '2026-12-04', 'done late: tomorrow, not the missed days');
  assert.equal(nextDue(task('2026-12-05', 'day'), day('2026-12-03')), '2026-12-06', 'done early: the date after its own');
  assert.equal(nextDue(task('2026-11-30', 'week'), day('2026-12-03')), '2026-12-07');
  assert.equal(nextDue(task('2024-01-15', 'month'), day('2026-12-03')), '2026-12-15', 'long overdue');
  assert.equal(nextDue(task('2020-01-01', 'day'), day('2026-12-03')), '2026-12-04', 'years overdue, fast');
});

test('completing makes a done copy for «Done» and moves the task on', () => {
  const t = task('2027-01-31', 'month', { remind: 60, time: '09:00', color: 'red' });
  const { copy, patch } = completeRepeating(t, day('2027-01-31'), 'c1', 1000);
  assert.equal(copy.id, 'c1');
  assert.equal(copy.done, true);
  assert.equal(copy.doneAt, 1000);
  assert.equal(copy.repeat, undefined, 'the copy does not repeat (bringing it back is a one-off)');
  assert.equal(copy.color, 'red');
  assert.equal(copy.due, '2027-01-31');
  assert.deepEqual(patch, { due: '2027-02-28', repeatDay: 31 });
  const after = { ...t, ...patch };
  assert.equal(completeRepeating(after, day('2027-02-28'), 'c2', 2000).patch.due, '2027-03-31', 'the 31st comes back');
  assert.equal(completeRepeating(task('2026-12-03', 'week'), day('2026-12-03'), 'c3', 1).patch.repeatDay, undefined);
});

test('a date changed by hand, or removed', () => {
  assert.deepEqual(withDue('2026-12-10'), { due: '2026-12-10', repeatDay: undefined });
  assert.deepEqual(withDue(''), { due: '', time: undefined, repeat: undefined, repeatDay: undefined, remind: undefined });
  assert.equal(isRepeating(task('', 'day')), false, 'no date, no repeat');
});

test('which days a repeating task falls on', () => {
  const w = task('2026-12-03', 'week');
  assert.deepEqual(datesBetween(w, '2026-12-01', '2026-12-31'), ['2026-12-03', '2026-12-10', '2026-12-17', '2026-12-24', '2026-12-31']);
  assert.deepEqual(datesBetween(w, '2026-11-01', '2026-11-30'), [], 'not before it starts');
  assert.ok(fallsOn(task('2025-06-15', 'month'), '2026-12-15'));
  assert.ok(!fallsOn(task('2025-06-15', 'month'), '2026-12-16'));
  assert.deepEqual(datesBetween(task('2026-12-05'), '2026-12-01', '2026-12-31'), ['2026-12-05'], 'one-off');
});

const data = (tasks: Task[]): AppData => ({ version: 1, lists: [], tasks, settings: {} });
const now = new Date(2026, 11, 3, 8, 0);
const only = { ...DEFAULT_NOTIFY, today: false, nudge: false, weekly: false };

test('reminder: at the time, 10 minutes, an hour or a day before, or none', () => {
  const at = (remind?: number) => planReminders(data([task('2026-12-05', undefined, { time: '14:30', remind })]), now, 'ru', only);
  const start = taskStart({ due: '2026-12-05', time: '14:30' });
  assert.equal(at()[0].at, start, 'unset: at the time, as in 1.0');
  assert.equal(at(0)[0].body, 'Время задачи: 14:30');
  assert.equal(at(10)[0].at, start - 10 * 60_000);
  assert.equal(at(10)[0].body, 'Через 10 минут, в 14:30');
  assert.equal(at(60)[0].body, 'Через час, в 14:30');
  assert.equal(at(1440)[0].at, start - 86_400_000);
  assert.equal(at(1440)[0].body, 'Завтра в 14:30');
  assert.equal(at(-1).length, 0);
  const off = { ...only, atTime: false };
  assert.equal(planReminders(data([task('2026-12-05', undefined, { time: '14:30' })]), now, 'ru', off).length, 0, '«at the time» off in settings: tasks that never chose stay quiet');
  assert.equal(planReminders(data([task('2026-12-05', undefined, { time: '14:30', remind: 10 })]), now, 'ru', off).length, 1, 'a reminder chosen in the task is kept');
});

test('a repeating task reminds on each of its dates, within the week and the iOS limit', () => {
  const r = planReminders(data([task('2026-11-20', 'day', { time: '09:00' })]), now, 'en', only);
  assert.equal(r.length, 7, 'every day of the coming week, even though the first date has passed');
  assert.equal(new Date(r[0].at).getDate(), 3);
  assert.equal(new Set(r.map((x) => x.id)).size, 7, 'ids differ');
  const many = data(Array.from({ length: 20 }, (_, i) => ({ ...task('2026-12-01', 'day', { time: '10:00' }), id: `t${i}` })));
  assert.ok(planReminders(many, now, 'en', DEFAULT_NOTIFY).length <= 64);
  const morning = planReminders(data([task('2026-11-05', 'month')]), now, 'ru', { ...DEFAULT_NOTIFY, nudge: false });
  assert.equal(morning.filter((x) => x.kind === 'today').length, 1, 'the morning list knows it is due on the 5th');
});

test('saved data keeps repeat and reminder only where they make sense; the card says how often', () => {
  const raw = JSON.parse(JSON.stringify(data([
    task('2026-12-05', 'month', { repeatDay: 31, time: '10:00', remind: 60 }),
    { ...task('', 'day', { remind: 10 }), id: 'b' },
    { ...task('2026-12-05', 'yearly' as never, { repeatDay: 12, remind: 7 }), id: 'c' },
  ])));
  const d = normaliseData(raw)!;
  assert.equal(d.tasks[0].repeat, 'month');
  assert.equal(d.tasks[0].repeatDay, 31);
  assert.equal(d.tasks[0].remind, 60);
  assert.equal(d.tasks[1].repeat, undefined, 'no date');
  assert.equal(d.tasks[1].remind, undefined, 'no time');
  assert.equal(d.tasks[2].repeat, undefined, 'unknown repeat');
  assert.equal(d.tasks[2].repeatDay, undefined);
  assert.equal(d.tasks[2].remind, undefined, 'unknown reminder');
  assert.equal(cardSubtitle(task('2026-12-05', 'month'), now, 'ru'), '5 дек. · ежемесячно');
  assert.equal(cardSubtitle(task('2026-12-05', 'week'), now, 'en'), 'Dec 5 · weekly');
});

done('repeat');
