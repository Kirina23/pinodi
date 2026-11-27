import { isLang, type Lang } from './langs';
import { EXTRA } from './locales';
import { STRINGS, type StringKey } from './strings';

export type { Lang, StringKey };

/**
 * Phone language → app language. English for any language the app does not speak.
 * Belarusian and Kazakh phones get Russian; Chinese is split by script (Taiwan, Hong Kong,
 * Macau and "Hant" → Traditional, the rest → Simplified).
 */
export function pickLang(code: string | null | undefined, tag?: string | null): Lang {
  const c = String(code || '').toLowerCase().slice(0, 2);
  if (c === 'ru' || c === 'be' || c === 'kk') return 'ru';
  if (c === 'zh') {
    const full = String(tag || '').toLowerCase();
    return /hant|-tw|-hk|-mo|_tw|_hk|_mo/.test(full) ? 'zh-Hant' : 'zh-Hans';
  }
  if (isLang(c)) return c;
  return 'en';
}

let current: Lang = 'en';

export function setLang(lang: Lang) {
  current = lang;
}

export function getLang(): Lang {
  return current;
}

/** The text of a key in a language (English when a translation is missing). */
export function raw(key: StringKey, lang: Lang = current): string {
  if (lang === 'en' || lang === 'ru') return STRINGS[key][lang];
  return EXTRA[lang]?.[key] ?? STRINGS[key].en;
}

/** Translate a key, filling {placeholders}. */
export function t(key: StringKey, vars?: Record<string, string | number>, lang: Lang = current): string {
  let s = raw(key, lang);
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
