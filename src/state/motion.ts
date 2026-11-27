// Smooth board changes: when cards appear, leave, grow or move, the others glide to their new places
// instead of jumping (iOS LayoutAnimation; the web stand simply redraws).
import { LayoutAnimation, Platform } from 'react-native';

export function animateLayout(ms = 260) {
  if (Platform.OS !== 'ios') return;
  LayoutAnimation.configureNext({
    duration: ms,
    create: { type: 'easeInEaseOut', property: 'opacity' },
    update: { type: 'spring', springDamping: 0.86 },
    delete: { type: 'easeInEaseOut', property: 'opacity' },
  });
}
