// What a photo of a bill suggests (1.2, table №9): its due date and its amount. The iPhone reads
// the text and the dates (modules/snapdo-vision); this file only decides, and is tested
// (tests/scan.test.ts). Nothing is filled in by itself: the task sheet shows the findings as two
// small chips, «Срок: 15 дек.» and «Сумма: 45,00 €», and the person taps one or ignores them.
//  • Due date: a date from today on (up to ~13 months ahead). A date on a «due / pay by / оплатить
//    до / срок…» line (or the line after it) wins; otherwise the earliest such date. Past dates
//    (the bill's own date) are never suggested. A time next to it is kept.
//  • Amount: a number with a currency ($ € £ ₽ ₸ ¥ ₩ ₺ R$, USD, EUR, руб…). One on a «total / amount
//    due / итого / к оплате…» line (or just under it) wins, then the biggest. On such a line a
//    number with cents counts even without a currency.
import { iso } from '../i18n/format';
import type { Lang } from '../i18n';

export interface ScanInput {
  lines: string[];
  /** Dates the iPhone found (NSDataDetector): ms since 1970, the text, the line. */
  dates: { at: number; text: string; line: number }[];
}
export interface ScanSuggestion {
  due?: { day: string; time?: string };
  amount?: string;
}

const DUE_WORDS = /\b(due|pay(?:ment)? by|payable|deadline|expires?)\b|оплат\S* до|срок|до оплаты|оплатить|fällig|zahlbar|échéance|à payer avant|payer avant|vencimiento|pagar antes|scadenza|vencimento|pagar até|son ödeme|期限|支払期日|납부\s*기한|기한|截止|到期|付款期限|繳費期限/i;
const TOTAL_WORDS = /\b(total|amount due|balance due|to pay|grand total|sum)\b|итог\S*|к оплате|сумма|всего|montant|net à payer|gesamt\S*|betrag|zu zahlen|importe|a pagar|totale|importo|valor|toplam|tutar|合計|金額|請求額|합계|금액|总计|合计|金额|總計|應付/i;
const CUR = String.raw`(?:R\$|US\$|[$€£₽₸¥₩₺₴]|USD|EUR|GBP|RUB|KZT|JPY|CNY|KRW|TRY|BRL|CHF|UAH|PLN|руб\.?|р\.|тг|грн|zł)`;
const NUM = String.raw`\d{1,3}(?:[   .,']\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?`;
const AMOUNT_RE = new RegExp(String.raw`(${CUR})\s?(${NUM})|(${NUM})\s?(${CUR})`, 'gi');
const BARE_RE = new RegExp(String.raw`(?:^|[^\d.,])(\d{1,3}(?:[   .,']\d{3})*[.,]\d{2})(?![\d.,])`, 'g');

/** "1 234,50" / "1,234.50" / "1.234,50" → 1234.5 */
export function amountValue(raw: string) {
  const s = raw.replace(/[   ']/g, '');
  const last = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
  if (last >= 0 && s.length - last - 1 <= 2) return Number(s.slice(0, last).replace(/[.,]/g, '') + '.' + s.slice(last + 1));
  return Number(s.replace(/[.,]/g, ''));
}

export function findAmount(lines: string[]): string | undefined {
  const found: { text: string; value: number; score: number }[] = [];
  const near = (i: number) => (TOTAL_WORDS.test(lines[i]) ? 10 : i > 0 && TOTAL_WORDS.test(lines[i - 1]) ? 6 : 0);
  lines.forEach((line, i) => {
    for (const m of line.matchAll(AMOUNT_RE)) {
      const num = m[2] ?? m[3];
      const value = amountValue(num);
      if (value > 0) found.push({ text: m[0].replace(/\s+/g, ' ').trim(), value, score: near(i) + 2 });
    }
    if (near(i) === 10 && !found.some((f) => lines[i].includes(f.text))) {
      for (const m of line.matchAll(BARE_RE)) {
        const value = amountValue(m[1]);
        if (value > 0) found.push({ text: m[1], value, score: 9 });
      }
    }
  });
  found.sort((a, b) => b.score - a.score || b.value - a.value);
  return found[0]?.text;
}

const TIME_RE = /\b([01]?\d|2[0-3]):([0-5]\d)\b/;

/** Dates written with numbers that the iPhone might miss: 15.12.2026, 15/12/26, 2026-12-15 (12/15/2026 in English). */
export function numericDates(lines: string[], lang: Lang): { day: string; line: number; text: string }[] {
  const out: { day: string; line: number; text: string }[] = [];
  const ok = (y: number, m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= new Date(y, m, 0).getDate();
  lines.forEach((line, i) => {
    for (const m of line.matchAll(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g)) {
      const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
      if (ok(y, mo, d)) out.push({ day: iso(new Date(y, mo - 1, d, 12)), line: i, text: m[0] });
    }
    for (const m of line.matchAll(/\b(\d{1,2})([./])(\d{1,2})\2(\d{4}|\d{2})\b/g)) {
      let [a, b] = [Number(m[1]), Number(m[3])];
      const y = m[4].length === 2 ? 2000 + Number(m[4]) : Number(m[4]);
      // English with slashes: month first (12/15/2026), unless that cannot be a date.
      if (lang === 'en' && m[2] === '/' && ok(y, a, b)) [a, b] = [b, a];
      if (ok(y, b, a)) out.push({ day: iso(new Date(y, b - 1, a, 12)), line: i, text: m[0] });
    }
  });
  return out;
}

export function findDue(scan: ScanInput, today: Date, lang: Lang): ScanSuggestion['due'] {
  const from = iso(today);
  const until = iso(new Date(today.getFullYear(), today.getMonth() + 13, today.getDate(), 12));
  const all = [
    ...scan.dates.map((d) => ({ day: iso(new Date(d.at)), line: d.line, text: d.text })),
    ...numericDates(scan.lines, lang),
  ].filter((d) => d.day >= from && d.day <= until);
  if (!all.length) return undefined;
  const isDue = (i: number) => DUE_WORDS.test(scan.lines[i] ?? '') || (i > 0 && DUE_WORDS.test(scan.lines[i - 1] ?? ''));
  const pool = all.some((d) => isDue(d.line)) ? all.filter((d) => isDue(d.line)) : all;
  const best = pool.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))[0];
  const t = best.text.match(TIME_RE) ?? (scan.lines[best.line] ?? '').match(TIME_RE);
  return { day: best.day, ...(t ? { time: `${t[1].padStart(2, '0')}:${t[2]}` } : null) };
}

export function suggest(scan: ScanInput | null, today: Date, lang: Lang): ScanSuggestion | null {
  if (!scan || !scan.lines.length) return null;
  const due = findDue(scan, today, lang);
  const amount = findAmount(scan.lines);
  return due || amount ? { ...(due ? { due } : null), ...(amount ? { amount } : null) } : null;
}

/** The languages the iPhone should read in: the app's first, then English. */
export function visionLanguages(lang: Lang): string[] {
  const tag: Record<Lang, string> = { en: 'en-US', ru: 'ru-RU', es: 'es-ES', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', ja: 'ja-JP', ko: 'ko-KR', 'zh-Hans': 'zh-Hans', 'zh-Hant': 'zh-Hant', tr: 'tr-TR' };
  return lang === 'en' ? ['en-US'] : [tag[lang], 'en-US'];
}
