// The app's languages (Liza, 27.11.2026: «приложение на английском + 10 самых популярных языков»).
// English is the main one and the fallback for any other phone language. Russian stays.
// The ten added ones are the largest App Store markets that read left to right.
export const LANGS = ['en', 'ru', 'es', 'pt', 'fr', 'de', 'it', 'ja', 'ko', 'zh-Hans', 'zh-Hant', 'tr'] as const;
export type Lang = (typeof LANGS)[number];

/** For date / time pickers and the calendar. */
export const LOCALE_TAG: Record<Lang, string> = {
  en: 'en-US',
  ru: 'ru-RU',
  es: 'es-ES',
  pt: 'pt-BR',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  ja: 'ja-JP',
  ko: 'ko-KR',
  'zh-Hans': 'zh-Hans-CN',
  'zh-Hant': 'zh-Hant-TW',
  tr: 'tr-TR',
};

/** Each language in its own words (for the web stand's language picker). */
export const LANG_NAMES: Record<Lang, string> = {
  en: 'English',
  ru: 'Русский',
  es: 'Español',
  pt: 'Português',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  ja: '日本語',
  ko: '한국어',
  'zh-Hans': '简体中文',
  'zh-Hant': '繁體中文',
  tr: 'Türkçe',
};

export function isLang(v: unknown): v is Lang {
  return typeof v === 'string' && (LANGS as readonly string[]).includes(v);
}

/** Chinese, Japanese and Korean: no "1 task / 2 tasks", time on a 24-hour clock, no comma before it. */
export function isCJK(lang: Lang) {
  return lang === 'ja' || lang === 'ko' || lang === 'zh-Hans' || lang === 'zh-Hant';
}
