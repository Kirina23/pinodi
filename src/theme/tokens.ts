// Design tokens copied 1:1 from the approved prototype (Photo_Plans_iPhone.html).
// :root{--bg:#f7f6f2;--card:#fff;--ink:#121210;--muted:#706e65;--line:#e7e5de;
//        --soft:#eeede7;--danger:#ae3630;--serif:Georgia,"Times New Roman",serif}
import { DynamicColorIOS, Platform, useColorScheme, type ColorValue } from 'react-native';

// 1.2 step 3 (table №1): dark theme, by the iPhone's own setting; 1.3: or light / dark chosen in the
// menu (theme/applyTheme). On iPhone every colour below is a light/dark pair that iOS switches by
// itself, even while the app is open. The web stand picks one at load: the menu's choice, else
// the browser's dark mode, or «#dark=1» / «#dark=0» in the address.
import { DARK, LIGHT, PALETTE, type ColorKey, type Palette } from './palette';
export { PALETTE, type ColorKey, type Palette };

/** Web stand: dark by the address («#dark=1» / «#dark=0») or the browser — what «Auto» means there. */
export function webDarkByDevice(): boolean {
  try {
    const g = globalThis as { location?: { hash?: string }; matchMedia?: (q: string) => { matches: boolean } };
    const h = g.location?.hash ?? '';
    if (/[#&]dark=1/.test(h)) return true;
    if (/[#&]dark=0/.test(h)) return false;
    return !!g.matchMedia?.('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}
function webDark(): boolean {
  // 1.3: the theme chosen in the menu wins (read straight from the saved plan, before anything loads).
  try {
    const raw = (globalThis as { localStorage?: Storage }).localStorage?.getItem('snapdo-data-v1');
    const theme = raw ? (JSON.parse(raw) as { settings?: { theme?: unknown } }).settings?.theme : undefined;
    if (theme === 'dark') return true;
    if (theme === 'light') return false;
  } catch {
    // no saved plan yet
  }
  return webDarkByDevice();
}
/** Web stand only: the scheme chosen at load. */
export const WEB_SCHEME: 'light' | 'dark' = Platform.OS === 'web' && webDark() ? 'dark' : 'light';

// iOS dynamic colours are opaque objects: remember which pair each one is, to resolve it to a
// plain string where a library needs one (SF Symbols tint, gradients, switches).
const pairs = new Map<unknown, readonly [string, string]>();
function make(k: ColorKey): ColorValue {
  if (Platform.OS === 'ios') {
    if (LIGHT[k] === DARK[k]) return LIGHT[k];
    const c = DynamicColorIOS({ light: LIGHT[k], dark: DARK[k] });
    pairs.set(c, [LIGHT[k], DARK[k]]);
    return c;
  }
  return WEB_SCHEME === 'dark' ? DARK[k] : LIGHT[k];
}

export const C = Object.fromEntries((Object.keys(LIGHT) as ColorKey[]).map((k) => [k, make(k)])) as { [K in ColorKey]: ColorValue };

/** A colour as a plain string for the given scheme (dynamic iOS colours → their light or dark half). */
export function resolveColor(c: ColorValue | undefined, scheme: 'light' | 'dark'): string | undefined {
  if (c === undefined || c === null) return undefined;
  if (typeof c === 'string') return c;
  const pair = pairs.get(c);
  if (pair) return scheme === 'dark' ? pair[1] : pair[0];
  return undefined;
}

/** The current scheme: iOS follows the iPhone setting live; the web stand keeps the one it loaded with. */
export function useScheme(): 'light' | 'dark' {
  const s = useColorScheme();
  if (Platform.OS === 'web') return WEB_SCHEME;
  return s === 'dark' ? 'dark' : 'light';
}

/** Plain-string colours for the current scheme (for libraries that need strings). */
export function usePalette(): Palette {
  return PALETTE[useScheme()];
}

// --serif: Georgia. Georgia ships with iOS, so the iPhone shows exactly the prototype's face.
export const SERIF = Platform.select({ ios: 'Georgia', default: 'Georgia, "Times New Roman", serif' });
// --sans: -apple-system → San Francisco on iOS.
export const SANS = Platform.select({ ios: undefined, default: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' });

// Text cards: Avenir Next Demi Bold in capitals. Avenir Next is built into iOS, so the app uses it
// for free (nothing is bundled). The web stand tries the real font first (Mac/iPhone browsers have it),
// otherwise shows the look-alike Nunito Sans.
export const AVENIR = Platform.select({ ios: 'Avenir Next', default: 'SnapdoAvenir, "Avenir Next", Avenir, sans-serif' });
export const AVENIR_WEIGHT = '600' as const;

export { CARD_RATIOS, FREE_CARD_LIMIT, PRO_CARD_LIMIT, MAX_FILE_MB } from '../model/constants';
