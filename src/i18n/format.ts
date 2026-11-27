// Pure date and number formatting. No Intl dependency, so results are identical
// on iPhone (Hermes), on the web stand and in tests.
import { isCJK, type Lang } from './langs';

const RU_MONTH_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
// Same abbreviations as toLocaleDateString('ru-RU', {month:'short'}) in the prototype: "6 нояб."
const RU_MONTH_SHORT = ['янв.', 'февр.', 'мар.', 'апр.', 'мая', 'июн.', 'июл.', 'авг.', 'сент.', 'окт.', 'нояб.', 'дек.'];
const RU_MONTH_NOM = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const EN_MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const EN_MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// The other European languages: day first. [long names, short names, "of" between day and month in a long date]
type Months = { long: string[]; short: string[]; of?: string; dot?: boolean };
const EU: Partial<Record<Lang, Months>> = {
  es: { long: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], short: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'], of: 'de' },
  pt: { long: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], short: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], of: 'de' },
  fr: { long: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], short: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'] },
  de: { long: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], short: ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'], dot: true },
  it: { long: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'], short: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'] },
  tr: { long: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], short: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'] },
};
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
/** 11月6日 / 11월 6일 */
function cjkDate(d: Date, lang: Lang) {
  return lang === 'ko' ? `${d.getMonth() + 1}월 ${d.getDate()}일` : `${d.getMonth() + 1}月${d.getDate()}日`;
}

/** Turkish capitals: i → İ, ı → I (plain uppercase would make «bir» into «BIR»). */
export function upperTr(s: string) {
  return s.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
}

export function pad2(n: number) {
  return String(n).padStart(2, '0');
}

/** Local calendar date → "YYYY-MM-DD". */
export function iso(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** "YYYY-MM-DD" → local Date at noon (noon avoids DST edge cases, as in the prototype). */
export function parseISO(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function noon(d: Date) {
  const r = new Date(d);
  r.setHours(12, 0, 0, 0);
  return r;
}

/** Monday of the week that contains d. */
export function monday(d: Date) {
  const r = noon(d);
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return r;
}

export function isValidISO(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

/** "6 нояб." / "Nov 6" / "6 nov" / "6. Nov." / "11月6日" */
export function shortDate(d: Date, lang: Lang) {
  if (lang === 'ru') return `${d.getDate()} ${RU_MONTH_SHORT[d.getMonth()]}`;
  if (lang === 'en') return `${EN_MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
  if (isCJK(lang)) return cjkDate(d, lang);
  const m = EU[lang]!;
  return `${d.getDate()}${m.dot ? '.' : ''} ${m.short[d.getMonth()]}`;
}

/** "6 ноября" / "November 6" / "6 de noviembre" / "6. November" / "11月6日" */
export function longDate(d: Date, lang: Lang) {
  if (lang === 'ru') return `${d.getDate()} ${RU_MONTH_GEN[d.getMonth()]}`;
  if (lang === 'en') return `${EN_MONTH[d.getMonth()]} ${d.getDate()}`;
  if (isCJK(lang)) return cjkDate(d, lang);
  const m = EU[lang]!;
  return `${d.getDate()}${m.dot ? '.' : ''} ${m.of ? m.of + ' ' : ''}${m.long[d.getMonth()]}`;
}

/** "Ноябрь 2026" / "November 2026" / "Noviembre 2026" / "2026年11月" / "2026년 11월" */
export function monthTitle(d: Date, lang: Lang) {
  if (lang === 'ru') return `${RU_MONTH_NOM[d.getMonth()]} ${d.getFullYear()}`;
  if (lang === 'en') return `${EN_MONTH[d.getMonth()]} ${d.getFullYear()}`;
  if (lang === 'ko') return `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
  if (isCJK(lang)) return `${d.getFullYear()}年${d.getMonth() + 1}月`;
  return `${cap(EU[lang]!.long[d.getMonth()])} ${d.getFullYear()}`;
}

/** A date with its year: "6 нояб. 2026 г." / "Nov 6, 2026" / "6 nov 2026" / "2026年11月6日". */
export function fullDate(d: Date, lang: Lang) {
  if (lang === 'ru') return `${shortDate(d, lang)} ${d.getFullYear()} г.`;
  if (lang === 'en') return `${shortDate(d, lang)}, ${d.getFullYear()}`;
  if (lang === 'ko') return `${d.getFullYear()}년 ${cjkDate(d, lang)}`;
  if (isCJK(lang)) return `${d.getFullYear()}年${cjkDate(d, lang)}`;
  return `${shortDate(d, lang)} ${d.getFullYear()}`;
}

/** Week range: "2–8 ноября", "30 нояб. – 6 дек." / "Nov 2–8", "Nov 30 – Dec 6" / "2 – 8 nov". */
export function weekRange(a: Date, z: Date, lang: Lang) {
  if (a.getMonth() === z.getMonth()) {
    if (lang === 'ru') return `${a.getDate()}–${longDate(z, lang)}`;
    if (lang === 'en') return `${EN_MONTH_SHORT[a.getMonth()]} ${a.getDate()}–${z.getDate()}`;
    if (lang === 'ko') return `${a.getMonth() + 1}월 ${a.getDate()}–${z.getDate()}일`;
    if (isCJK(lang)) return `${a.getMonth() + 1}月${a.getDate()}–${z.getDate()}日`;
    const m = EU[lang]!;
    return m.dot ? `${a.getDate()}.–${z.getDate()}. ${m.short[a.getMonth()]}` : `${a.getDate()}–${z.getDate()} ${m.short[a.getMonth()]}`;
  }
  return `${shortDate(a, lang)} – ${shortDate(z, lang)}`;
}

/** Russian plural: 1 файл, 2 файла, 5 файлов, 11 файлов, 21 файл. */
export function ruPlural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a >= 11 && a <= 14) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

// Counted words: [one, many] for languages with "1 / many"; CJK has one form and its own order.
type Forms = { one: string; many: string } | ((n: number) => string);
const WORDS: Record<'file' | 'task' | 'day', Partial<Record<Lang, Forms>>> = {
  file: {
    en: { one: 'file', many: 'files' }, es: { one: 'archivo', many: 'archivos' }, pt: { one: 'arquivo', many: 'arquivos' }, fr: { one: 'fichier', many: 'fichiers' },
    de: { one: 'Datei', many: 'Dateien' }, it: { one: 'file', many: 'file' }, tr: { one: 'dosya', many: 'dosya' },
    ja: (n) => `ファイル${n}件`, ko: (n) => `파일 ${n}개`, 'zh-Hans': (n) => `${n} 个文件`, 'zh-Hant': (n) => `${n} 個檔案`,
  },
  task: {
    en: { one: 'task', many: 'tasks' }, es: { one: 'tarea', many: 'tareas' }, pt: { one: 'tarefa', many: 'tarefas' }, fr: { one: 'tâche', many: 'tâches' },
    de: { one: 'Aufgabe', many: 'Aufgaben' }, it: { one: 'attività', many: 'attività' }, tr: { one: 'görev', many: 'görev' },
    ja: (n) => `タスク${n}件`, ko: (n) => `할 일 ${n}개`, 'zh-Hans': (n) => `${n} 个任务`, 'zh-Hant': (n) => `${n} 個任務`,
  },
  day: {
    en: { one: 'day', many: 'days' }, es: { one: 'día', many: 'días' }, pt: { one: 'dia', many: 'dias' }, fr: { one: 'jour', many: 'jours' },
    de: { one: 'Tag', many: 'Tage' }, it: { one: 'giorno', many: 'giorni' }, tr: { one: 'gün', many: 'gün' },
    ja: (n) => `${n}日間`, ko: (n) => `${n}일`, 'zh-Hans': (n) => `${n} 天`, 'zh-Hant': (n) => `${n} 天`,
  },
};
function counted(word: 'file' | 'task' | 'day', n: number, lang: Lang) {
  const f = WORDS[word][lang] ?? WORDS[word].en!;
  if (typeof f === 'function') return f(n);
  // French says "1 jour", "0 jour"; everyone else: only 1 is singular.
  const one = lang === 'fr' ? Math.abs(n) < 2 : Math.abs(n) === 1;
  return `${n} ${one ? f.one : f.many}`;
}

export function fileCount(n: number, lang: Lang) {
  return lang === 'ru' ? `${n} ${ruPlural(n, 'файл', 'файла', 'файлов')}` : counted('file', n, lang);
}

export function taskCount(n: number, lang: Lang) {
  return lang === 'ru' ? `${n} ${ruPlural(n, 'задача', 'задачи', 'задач')}` : counted('task', n, lang);
}

/** 59:59 — minutes and seconds left (never negative). */
export function countdown(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
}

export function dayCount(n: number, lang: Lang) {
  return lang === 'ru' ? `${n} ${ruPlural(n, 'день', 'дня', 'дней')}` : counted('day', n, lang);
}

/** 0:04, 1:05, 12:30 */
export function durationLabel(seconds: number | undefined) {
  const n = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(n / 60)}:${pad2(n % 60)}`;
}
