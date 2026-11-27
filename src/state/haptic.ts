// A light tap in the hand for important moments (iPhone only; the web stand has no haptics).
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type HapticKind = 'light' | 'medium' | 'success' | 'warning' | 'select' | 'soft';

export function haptic(kind: HapticKind = 'light') {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === 'warning') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    else if (kind === 'select') Haptics.selectionAsync();
    else if (kind === 'soft') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    else Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  } catch {}
}
