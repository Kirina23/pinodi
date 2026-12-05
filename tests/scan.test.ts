// 1.2 №9: what a photo of a bill suggests (the reading itself happens on the iPhone).
import assert from 'node:assert/strict';
import { amountValue, findAmount, findDue, numericDates, suggest, visionLanguages } from '../src/model/scan';
import { done, test } from './_t';

const today = new Date(2026, 11, 3, 10);
const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();

test('amount: next to «total / итого / к оплате» wins, then the biggest', () => {
  assert.equal(findAmount(['Coffee $4.50', 'Sandwich $8.00', 'Total $12.50']), '$12.50');
  assert.equal(findAmount(['Счёт № 1245 от 01.12.2026', 'Услуги 3 000,00 ₽', 'К оплате: 3 600,00 ₽']), '3 600,00 ₽');
  assert.equal(findAmount(['Amount due', 'EUR 1.234,50']), 'EUR 1.234,50', 'the total on the next line');
  assert.equal(findAmount(['Rent 950 €', 'Deposit 1 900 €']), '1 900 €', 'no total: the biggest');
  assert.equal(findAmount(['Итого: 4 500,00']), '4 500,00', 'on a total line, cents without a currency count');
  assert.equal(findAmount(['Invoice 2026-12-15', 'Phone +1 555 0100']), undefined, 'numbers without money: nothing');
  assert.equal(findAmount(['合計 ¥3,980']), '¥3,980');
  assert.equal(amountValue('1 234,50'), 1234.5);
  assert.equal(amountValue('1,234.50'), 1234.5);
  assert.equal(amountValue('1.234,50'), 1234.5);
  assert.equal(amountValue('3,980'), 3980);
});

test('due date: from today on, the «due / оплатить до» line wins; the bill\'s own date is never offered', () => {
  const bill = { lines: ['Invoice date: Nov 28, 2026', 'Due date: Dec 15, 2026', 'Total $45.00'], dates: [{ at: at(2026, 11, 28), text: 'Nov 28, 2026', line: 0 }, { at: at(2026, 12, 15), text: 'Dec 15, 2026', line: 1 }] };
  assert.deepEqual(findDue(bill, today, 'en'), { day: '2026-12-15' });
  const two = { lines: ['Delivery 10.12.2026', 'Оплатить до 20.12.2026'], dates: [] };
  assert.deepEqual(findDue(two, today, 'ru'), { day: '2026-12-20' }, 'the «оплатить до» one, not the earlier delivery date');
  const plain = { lines: ['Встреча 05.12.2026', 'Повтор 18.12.2026'], dates: [] };
  assert.deepEqual(findDue(plain, today, 'ru'), { day: '2026-12-05' }, 'no due word: the earliest coming date');
  assert.equal(findDue({ lines: ['Счёт от 01.11.2026'], dates: [] }, today, 'ru'), undefined, 'only past dates: nothing');
  assert.equal(findDue({ lines: ['Valid until 2031-01-01'], dates: [] }, today, 'en'), undefined, 'years ahead: not a due date');
  assert.deepEqual(findDue({ lines: ['Appointment 12/20/2026 at 14:30'], dates: [] }, today, 'en'), { day: '2026-12-20', time: '14:30' }, 'a time next to it is kept');
  assert.deepEqual(findDue({ lines: ['Termin'], dates: [{ at: at(2026, 12, 9, 9, 15), text: '9. Dezember um 9:15', line: 0 }] }, today, 'de'), { day: '2026-12-09', time: '09:15' });
});

test('dates written with numbers', () => {
  assert.deepEqual(numericDates(['15.12.2026'], 'ru').map((d) => d.day), ['2026-12-15']);
  assert.deepEqual(numericDates(['15/12/26'], 'fr').map((d) => d.day), ['2026-12-15']);
  assert.deepEqual(numericDates(['12/15/2026'], 'en').map((d) => d.day), ['2026-12-15'], 'English: month first');
  assert.deepEqual(numericDates(['15/12/2026'], 'en').map((d) => d.day), ['2026-12-15'], 'English, but it can only be day first');
  assert.deepEqual(numericDates(['2026-12-15'], 'ja').map((d) => d.day), ['2026-12-15']);
  assert.deepEqual(numericDates(['31.02.2026', '45.00'], 'ru'), [], 'not a date');
});

test('nothing found, or nothing read: no chips', () => {
  assert.equal(suggest(null, today, 'ru'), null);
  assert.equal(suggest({ lines: [], dates: [] }, today, 'ru'), null);
  assert.equal(suggest({ lines: ['Купить молоко'], dates: [] }, today, 'ru'), null);
  assert.deepEqual(suggest({ lines: ['Оплатить до 20.12.2026', 'К оплате 1 200 ₽'], dates: [] }, today, 'ru'), { due: { day: '2026-12-20' }, amount: '1 200 ₽' });
});

test('the iPhone reads in the app language first, then English', () => {
  assert.deepEqual(visionLanguages('ru'), ['ru-RU', 'en-US']);
  assert.deepEqual(visionLanguages('en'), ['en-US']);
  assert.deepEqual(visionLanguages('zh-Hant'), ['zh-Hant', 'en-US']);
});

done('scan');
