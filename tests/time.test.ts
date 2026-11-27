import { test, done, assert } from './_t';
import { cardSubtitle, defaultTime, isValidTime, normaliseData, timeLabel, whenLabel } from '../src/model/logic';
import { planReminders, DEFAULT_NOTIFY, MAX_TIMED, taskStart } from '../src/model/reminders';
import { shareText } from '../src/model/share';
import { iso, addDays } from '../src/i18n/format';
import type { AppData, Task } from '../src/model/types';

const now = new Date(2026, 10, 26, 13, 20); // Thursday 26 Nov 2026, 13:20
const task = (id: string, due: string, extra: Partial<Task> = {}): Task => ({ id, title: id, note: '', due, listId: '', done: false, size: 1, cover: null, files: [], createdAt: 0, ...extra });
const data = (tasks: Task[]): AppData => ({ version: 1, lists: [], tasks, settings: {} });
const day = (n: number) => iso(addDays(now, n));
const only = { today: false, nudge: false, weekly: false, hour: 9 };

test('time is kept as HH:MM', () => {
  for (const v of ['00:00', '09:05', '14:30', '23:59']) assert.ok(isValidTime(v), v);
  for (const v of ['24:00', '9:00', '14:60', '', null, 1430]) assert.ok(!isValidTime(v), String(v));
});

test('time on the card and when sharing', () => {
  assert.equal(timeLabel('14:30', 'ru'), '14:30');
  assert.equal(timeLabel('14:30', 'en'), '2:30 PM');
  assert.equal(timeLabel('00:05', 'en'), '12:05 AM');
  assert.equal(whenLabel({ due: '2026-11-27', time: '14:30' }, now, 'ru'), '27 нояб. 14:30');
  assert.equal(whenLabel({ due: '2026-11-27' }, now, 'ru'), '27 нояб.');
  assert.equal(whenLabel({ due: '', time: '14:30' }, now, 'ru'), '', 'no time without a date');
  assert.ok(cardSubtitle(task('a', '2026-11-27', { time: '09:00' }), now, 'ru').startsWith('27 нояб. 09:00'));
  assert.ok(shareText([task('Стоматолог', '2026-11-27', { time: '09:00' })], 'План', '', now, 'ru').includes('Стоматолог · 27 нояб. 09:00'));
});

test('"Добавить время": today the next full hour, other days 9:00', () => {
  assert.equal(defaultTime(iso(now), now), '14:00');
  assert.equal(defaultTime(iso(now), new Date(2026, 10, 26, 23, 40)), '23:00');
  assert.equal(defaultTime(day(1), now), '09:00');
});

test('saved data: a bad time is dropped, a time without a date too', () => {
  const raw = { version: 1, lists: [], settings: {}, tasks: [task('a', '2026-11-27', { time: '14:30' }), task('b', '2026-11-27', { time: '25:00' }), task('c', '', { time: '10:00' })] };
  const d = normaliseData(JSON.parse(JSON.stringify(raw)))!;
  assert.equal(d.tasks[0].time, '14:30');
  assert.equal(d.tasks[1].time, undefined);
  assert.equal(d.tasks[2].time, undefined);
});

test('saved data: calendar settings are cleaned', () => {
  const d = normaliseData({ version: 1, lists: [], tasks: [], settings: { calendar: { on: true, calendarId: 'home', links: { a: { eventId: 'e1', calendarId: 'home', sig: 's' }, b: { eventId: '' }, c: 5 } } } })!;
  assert.deepEqual(d.settings.calendar, { on: true, calendarId: 'home', links: { a: { eventId: 'e1', calendarId: 'home', sig: 's' } } });
  assert.equal(normaliseData({ version: 1, lists: [], tasks: [], settings: {} })!.settings.calendar, undefined);
});

test('a task with a time gets one message exactly then', () => {
  const d = data([task('Стоматолог', day(1), { time: '09:30' }), task('Без времени', day(1)), task('Прошло', day(0), { time: '10:00' }), task('Готово', day(1), { time: '11:00', done: true })]);
  const r = planReminders(d, now, 'ru', only);
  assert.equal(r.length, 1);
  assert.equal(r[0].kind, 'time');
  assert.equal(r[0].title, 'Стоматолог');
  assert.equal(r[0].body, 'Время задачи — 09:30');
  assert.equal(r[0].at, taskStart({ due: day(1), time: '09:30' }));
  assert.equal(planReminders(d, now, 'ru', { ...only, atTime: false }).length, 0, 'can be turned off');
});

test('timed messages are kept next to the morning one, and there are never too many', () => {
  const d = data([task('А', day(1), { time: '15:00' }), task('Б', day(1))]);
  const r = planReminders(d, now, 'ru', DEFAULT_NOTIFY);
  assert.deepEqual(r.filter((x) => iso(new Date(x.at)) === day(1)).map((x) => x.kind), ['today', 'time']);
  const many = data(Array.from({ length: 90 }, (_, i) => task(`t${i}`, day(1 + (i % 6)), { time: `${String(8 + (i % 12)).padStart(2, '0')}:00` })));
  assert.equal(planReminders(many, now, 'ru', only).length, MAX_TIMED);
  assert.ok(planReminders(many, now, 'ru', DEFAULT_NOTIFY).length <= 64, 'iOS limit');
});

done('time');
