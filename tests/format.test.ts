import { test, done, assert } from './_t';
import { iso, parseISO, monday, weekRange, monthTitle, shortDate, longDate, ruPlural, fileCount, taskCount, durationLabel, dayCount, addDays, upperTr } from '../src/i18n/format';

test('iso/parse round trip', () => {
  assert.equal(iso(parseISO('2026-11-04')), '2026-11-04');
  assert.equal(parseISO('2026-03-29').getHours(), 12);
});
test('monday is the start of week', () => {
  assert.equal(iso(monday(parseISO('2026-11-04'))), '2026-11-02'); // Wednesday
  assert.equal(iso(monday(parseISO('2026-11-08'))), '2026-11-02'); // Sunday
  assert.equal(iso(monday(parseISO('2026-11-09'))), '2026-11-09'); // Monday
});
test('week range text, ru and en', () => {
  const a = parseISO('2026-11-02');
  assert.equal(weekRange(a, addDays(a, 6), 'ru'), '2–8 ноября');
  assert.equal(weekRange(a, addDays(a, 6), 'en'), 'Nov 2–8');
  const b = parseISO('2026-11-30');
  assert.equal(weekRange(b, addDays(b, 6), 'ru'), '30 нояб. – 6 дек.');
  assert.equal(weekRange(b, addDays(b, 6), 'en'), 'Nov 30 – Dec 6');
});
test('month title', () => {
  assert.equal(monthTitle(parseISO('2026-11-04'), 'ru'), 'Ноябрь 2026');
  assert.equal(monthTitle(parseISO('2026-05-04'), 'en'), 'May 2026');
});
test('short date like the prototype', () => {
  assert.equal(shortDate(parseISO('2026-11-06'), 'ru'), '6 нояб.');
  assert.equal(shortDate(parseISO('2026-05-06'), 'ru'), '6 мая');
  assert.equal(shortDate(parseISO('2026-11-06'), 'en'), 'Nov 6');
});
test('russian plurals', () => {
  const f = (n: number) => ruPlural(n, 'файл', 'файла', 'файлов');
  assert.deepEqual([1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 111].map(f), ['файл', 'файла', 'файла', 'файлов', 'файлов', 'файлов', 'файлов', 'файл', 'файла', 'файлов', 'файл', 'файлов']);
  assert.equal(fileCount(3, 'ru'), '3 файла');
  assert.equal(fileCount(1, 'en'), '1 file');
  assert.equal(fileCount(2, 'en'), '2 files');
  assert.equal(dayCount(7, 'ru'), '7 дней');
  assert.equal(dayCount(3, 'ru'), '3 дня');
});
test('duration label', () => {
  assert.equal(durationLabel(4), '0:04');
  assert.equal(durationLabel(65.9), '1:05');
  assert.equal(durationLabel(undefined), '0:00');
});
test('№24: dates and counts in the 10 new languages', () => {
  const d = new Date(2026, 4, 7, 12), z = new Date(2026, 4, 13, 12);
  assert.equal(longDate(d, 'es'), '7 de mayo');
  assert.equal(longDate(d, 'de'), '7. Mai');
  assert.equal(shortDate(d, 'ja'), '5月7日');
  assert.equal(shortDate(d, 'ko'), '5월 7일');
  assert.equal(monthTitle(d, 'zh-Hans'), '2026年5月');
  assert.equal(monthTitle(d, 'fr'), 'Mai 2026');
  assert.equal(weekRange(d, z, 'it'), '7–13 mag');
  assert.equal(weekRange(d, z, 'de'), '7.–13. Mai');
  assert.equal(weekRange(d, z, 'ja'), '5月7–13日');
  assert.equal(weekRange(d, new Date(2026, 5, 2, 12), 'pt'), '7 mai – 2 jun');
  assert.equal(fileCount(1, 'fr'), '1 fichier');
  assert.equal(fileCount(5, 'pt'), '5 arquivos');
  assert.equal(taskCount(3, 'tr'), '3 görev');
  assert.equal(dayCount(14, 'de'), '14 Tage');
  assert.equal(upperTr('bir şey ılık'), 'BİR ŞEY ILIK');
});
done('format');
