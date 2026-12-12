// Colour label of a task (1.2 step 4, table №3): «no colour» and six colours, like Finder tags.
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import type { StringKey } from '../i18n/strings';
import { TAG_COLORS, TAG_HEX, type TagColor } from '../model/types';
import { C } from '../theme/tokens';
import { haptic } from '../state/haptic';
import { Icon } from './Icon';
import { T, Tap } from './ui';

export const COLOR_NAME: Record<TagColor, StringKey> = { red: 'colorRed', orange: 'colorOrange', yellow: 'colorYellow', green: 'colorGreen', blue: 'colorBlue', purple: 'colorPurple' };

export function ColorRow({ value, onChange, testID }: { value: TagColor | undefined; onChange: (c: TagColor | undefined) => void; testID: string }) {
  // 1.3 («чтобы работали эти кружки»): 30 × 36 pt targets with 2 pt between them were easy to miss
  // with a finger. Now the circles have a line of their own, each a full 44 pt target spread across
  // the row; the chosen one gets a ring with a gap (like the Finder and Reminders) and a check, the
  // name of the colour shows on the right, and a light tick in the hand confirms the choice.
  const pick = (c: TagColor | undefined) => {
    if (c === value) return;
    haptic('select');
    onChange(c);
  };
  return (
    <View testID={`${testID}-row`}>
      <View style={styles.head}>
        <Icon name="tag" size={20} />
        <T style={styles.label}>{t('tagColor')}</T>
        <T style={styles.current} numberOfLines={1} testID={`${testID}-current`}>
          {value ? t(COLOR_NAME[value]) : t('tagNone')}
        </T>
      </View>
      <View style={styles.dots} accessibilityRole="radiogroup">
        <Tap style={styles.hit} scale onPress={() => pick(undefined)} accessibilityRole="radio" accessibilityState={{ checked: !value }} aria-checked={!value} accessibilityLabel={t('tagNone')} testID={`${testID}-none`}>
          <View style={[styles.ring, !value && { borderColor: C.ink }]}>
            <View style={[styles.dot, styles.none]}>
              <View style={styles.slash} />
            </View>
          </View>
        </Tap>
        {TAG_COLORS.map((c) => {
          const on = value === c;
          return (
            <Tap key={c} style={styles.hit} scale onPress={() => pick(c)} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={t(COLOR_NAME[c])} testID={`${testID}-${c}`}>
              <View style={[styles.ring, on && { borderColor: TAG_HEX[c] }]}>
                <View style={[styles.dot, { backgroundColor: TAG_HEX[c] }]}>{on ? <Icon name="check" size={13} color="#ffffff" weight="bold" /> : null}</View>
              </View>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

/** The small label dot on a card or a list row. */
export function TagDot({ color, size = 10, ring, testID }: { color: TagColor; size?: number; ring?: boolean; testID?: string }) {
  return <View testID={testID} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: TAG_HEX[color], borderWidth: ring ? 1.5 : 0, borderColor: '#ffffff' }} accessibilityLabel={t(COLOR_NAME[color])} />;
}

const styles = StyleSheet.create({
  // The same line as a .form-row: icon · label · value.
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 5, paddingHorizontal: 14, minHeight: 48 },
  label: { fontSize: 14, flex: 1 },
  current: { fontSize: 14, color: C.muted, flexShrink: 1 },
  // Seven 44 pt targets across the row.
  dots: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 6, paddingBottom: 6 },
  hit: { width: 44, minWidth: 36, flexShrink: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  // The chosen one: a ring with a gap around the circle, in its own colour (the text colour for «none»).
  ring: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  dot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  none: { borderWidth: 1.5, borderColor: C.faint, overflow: 'hidden' },
  slash: { width: 30, height: 1.5, backgroundColor: C.faint, transform: [{ rotate: '-45deg' }] },
});
