// Web stand only: colours are picked once at load (theme/tokens), so a different choice reloads
// the page once the setting is saved.
import { WEB_SCHEME, webDarkByDevice } from './tokens';

let pending: ReturnType<typeof setTimeout> | null = null;
export function applyTheme(theme: 'light' | 'dark' | undefined) {
  const want = theme ?? (webDarkByDevice() ? 'dark' : 'light');
  if (want === WEB_SCHEME || pending) return;
  pending = setTimeout(() => (globalThis as { location?: { reload: () => void } }).location?.reload(), 250);
}
