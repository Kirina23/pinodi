// 1.3: light or dark chosen in the menu. On iPhone the whole app (every dynamic colour, the
// keyboard, the system sheets) switches at once; unset follows the iPhone again.
import { Appearance } from 'react-native';

export function applyTheme(theme: 'light' | 'dark' | undefined) {
  try {
    Appearance.setColorScheme(theme ?? 'unspecified');
  } catch {
    // an old React Native without the override: the app keeps following the iPhone
  }
}
