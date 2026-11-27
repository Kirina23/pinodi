// Translations beyond Russian and English (src/i18n/strings.ts). Each file has every key;
// tests/i18n.test.ts checks that and that the {placeholders} match English.
import type { Lang } from '../langs';
import type { StringKey } from '../strings';
import de from './de';
import es from './es';
import fr from './fr';
import it from './it';
import ja from './ja';
import ko from './ko';
import pt from './pt';
import tr from './tr';
import zhHans from './zh-Hans';
import zhHant from './zh-Hant';

export type Dict = Record<StringKey, string>;

export const EXTRA: Partial<Record<Lang, Dict>> = { es, pt, fr, de, it, ja, ko, 'zh-Hans': zhHans, 'zh-Hant': zhHant, tr };
