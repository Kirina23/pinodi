// "Upgrade ›" — a small dark pill in the header, next to Share and ☰ (same English word in every language).
// After the purchase it is gone from the header (1.3, Лиза): Pro lives in the menu then (ProCard).
// One short word so it never wraps; while the one-time offer runs it shows its countdown.
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { C } from '../theme/tokens';
import { Icon } from './Icon';
import { Shine } from './Shine';
import { T, Tap } from './ui';

export function ProPill({ onPress, compact, timer }: { onPress: () => void; compact?: boolean; /** "52:13" while the one-time offer runs */ timer?: string }) {
  const label = timer ? t('offerPill', { time: timer }) : t('upgradeNow');
  return (
    <Tap scale onPress={onPress} style={styles.hit} accessibilityRole="button" accessibilityLabel={timer ? t('offerPillLabel', { time: timer }) : t('upgradeNow')} accessibilityHint={timer ? undefined : t('upgradeHint')} testID="pro-pill">
      <View style={[styles.pill, compact && styles.pillCompact]}>
        <T style={[styles.text, compact && { fontSize: 13 }, !!timer && styles.timer]} maxFontSizeMultiplier={1.2} numberOfLines={1}>
          {label}
        </T>
        <Icon name="right" size={12} color={C.bg} weight="bold" />
        <Shine radius={17} />
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  // 44 pt touch target around a 34 pt pill.
  hit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingLeft: 14, paddingRight: 12, borderRadius: 17, backgroundColor: C.ink, overflow: 'hidden' },
  pillCompact: { paddingLeft: 12, paddingRight: 10, gap: 4 },
  text: { color: C.bg, fontSize: 14, fontWeight: '600', letterSpacing: -0.1 },
  timer: { fontVariant: ['tabular-nums'] },
});
