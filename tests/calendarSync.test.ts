import { test, done, assert } from './_t';
import { eventSpec, planSync, specSig, syncedCount, EVENT_MINUTES } from '../src/model/calendarSync';
import type { CalendarSettings, Task } from '../src/model/types';

const task = (id: string, due: string, extra: Partial<Task> = {}): Task => ({ id, title: id, note: '', due, listId: '', done: false, size: 1, cover: null, files: [], createdAt: 0, ...extra });
const cal = (extra: Partial<CalendarSettings> = {}): CalendarSettings => ({ on: true, calendarId: 'home', links: {}, ...extra });
const link = (t: Task, calendarId = 'home') => ({ eventId: `ev-${t.id}`, calendarId, sig: specSig(eventSpec(t, 'ru')!) });

test('only own, open tasks with a date become events', () => {
  assert.equal(eventSpec(task('a', ''), 'ru'), null, 'no date');
  assert.equal(eventSpec(task('a', '2026-11-27', { done: true }), 'ru'), null, 'done');
  assert.equal(eventSpec(task('a', '2026-11-27', { demo: true }), 'ru'), null, 'example card');
  assert.ok(eventSpec(task('a', '2026-11-27'), 'ru'));
});

test('without a time — all day; with a time — 30 minutes from then (local time)', () => {
  const day = eventSpec(task('a', '2026-11-27'), 'ru')!;
  assert.equal(day.allDay, true);
  assert.equal(new Date(day.start).getDate(), 27);
  assert.equal(new Date(day.end).getDate(), 27, 'one day only');
  const at = eventSpec(task('a', '2026-11-27', { time: '14:30' }), 'ru')!;
  assert.equal(at.allDay, false);
  assert.equal(new Date(at.start).getHours(), 14);
  assert.equal(new Date(at.start).getMinutes(), 30);
  assert.equal(at.end - at.start, EVENT_MINUTES * 60_000);
});

test('title: one line, short; a photo without a caption gets a name', () => {
  assert.equal(eventSpec(task('x', '2026-11-27', { title: '  Купить\n  хлеб  ' }), 'ru')!.title, 'Купить хлеб');
  assert.equal(eventSpec(task('x', '2026-11-27', { title: '', note: 'Чек из магазина\nещё строка' }), 'ru')!.title, 'Чек из магазина');
  assert.equal(eventSpec(task('x', '2026-11-27', { title: '' }), 'ru')!.title, 'Задача с фото');
  assert.equal(eventSpec(task('x', '2026-11-27', { title: '' }), 'en')!.title, 'Photo task');
  const long = eventSpec(task('x', '2026-11-27', { title: 'а'.repeat(400) }), 'ru')!.title;
  assert.ok(long.length <= 120 && long.endsWith('…'));
});

test('new task with a date → create; nothing changed → nothing to do', () => {
  const a = task('a', '2026-11-27');
  const ops = planSync([a, task('b', '')], cal(), 'ru');
  assert.equal(ops.length, 1);
  assert.equal(ops[0].kind, 'create');
  assert.equal(planSync([a], cal({ links: { a: link(a) } }), 'ru').length, 0);
});

test('date, time, title or note changed → update the same event', () => {
  const a = task('a', '2026-11-27');
  const links = { a: link(a) };
  for (const changed of [{ due: '2026-11-28' }, { time: '09:00' }, { title: 'Другое' }, { note: 'заметка' }]) {
    const ops = planSync([{ ...a, ...changed }], cal({ links }), 'ru');
    assert.equal(ops.length, 1, JSON.stringify(changed));
    assert.equal(ops[0].kind, 'update');
    assert.equal((ops[0] as { eventId: string }).eventId, 'ev-a');
  }
  // Size, list or order do not touch the calendar.
  assert.equal(planSync([{ ...a, size: 3, listId: 'x' }], cal({ links }), 'ru').length, 0);
});

test('done, deleted or no date any more → the event is removed', () => {
  const a = task('a', '2026-11-27');
  const links = { a: link(a) };
  for (const tasks of [[{ ...a, done: true }], [], [{ ...a, due: '' }]]) {
    const ops = planSync(tasks, cal({ links }), 'ru');
    assert.equal(ops.length, 1);
    assert.equal(ops[0].kind, 'delete');
    assert.equal((ops[0] as { eventId: string }).eventId, 'ev-a');
  }
});

test('turned off → every Pinodi event is removed, nothing is made', () => {
  const a = task('a', '2026-11-27');
  const b = task('b', '2026-11-29');
  const ops = planSync([a, b, task('c', '2026-11-30')], cal({ on: false, links: { a: link(a), b: link(b) } }), 'ru');
  assert.deepEqual(ops.map((o) => o.kind), ['delete', 'delete']);
  assert.equal(planSync([a], undefined, 'ru').length, 0, 'never turned on: nothing at all');
});

test('another calendar chosen → removed from the old one first, then made in the new one', () => {
  const a = task('a', '2026-11-27');
  const ops = planSync([a], cal({ calendarId: 'work', links: { a: link(a, 'home') } }), 'ru');
  assert.deepEqual(ops.map((o) => o.kind), ['delete', 'create']);
  assert.equal((ops[1] as { calendarId: string }).calendarId, 'work');
});

test('the count in settings', () => {
  const a = task('a', '2026-11-27');
  assert.equal(syncedCount(cal({ links: { a: link(a), b: link(task('b', '2026-11-28'), 'old') } })), 1);
  assert.equal(syncedCount(cal({ on: false, links: { a: link(a) } })), 0);
});

done('calendarSync');
